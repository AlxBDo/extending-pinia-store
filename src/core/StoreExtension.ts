import { computed, isRef, toRaw, toRef } from "vue";
import { isEmpty, EnhancedStore } from "pinia-plugin-subscription/helpers";
import ParentStore from "../plugins/parentStore"
import { pluginName } from "../utils/constants";
import type { Pinia, StateTree, Store as PiniaStore } from "pinia";
import type { CustomStore, EnhancedStoreOptions } from "pinia-plugin-subscription/types";
import type { ParentStore as ParentStoreType, ParentStoreInterface } from "../types/plugin";
import type { ExtendedStoreOptions, ParentStoreOptions } from "../types/store";


const extendedActionsDefault = ['removePersistedState', 'watch', '$reset']

type DynamicStore = PiniaStore & Record<string, unknown>
type DynamicState = StateTree & Record<string, unknown>

const isProd = import.meta.env.PROD
const inheritedStatePresence = new WeakMap<object, Set<string>>()

export default class StoreExtension extends EnhancedStore {
    protected override _name: string = 'StoreExtension'
    private _extendedActions?: Set<string>
    private _parentsStores: CustomStore<Record<string, never>, StateTree>[] = []
    private _parentsStoresOptionsMap: Map<string, ParentStoreOptions> = new Map<string, ParentStoreOptions>()
    private _parentStateKeysBeforeBuild = new Map<string, Set<string>>()
    private _initialStoreKeys = new Set<string>()
    private _inheritedStateKeys = new Set<string>()
    private _isOptionsStore: boolean
    protected static override _requiredKeys?: string[] | undefined = ['parentsStores']

    constructor(store: PiniaStore, options: EnhancedStoreOptions) {
        super(store, options)
        this._isOptionsStore = 'state' in options && typeof options.state === 'function'
    }


    get actionsToRename(): Record<string, string> | undefined {
        return this.extensionOptions.actionsToRename
    }

    get extendedActions(): Set<string> {
        return this._extendedActions as Set<string>
    }

    private get extensionOptions(): ExtendedStoreOptions {
        return this.options as ExtendedStoreOptions
    }

    private get extendedStore(): DynamicStore {
        return this.store as DynamicStore
    }

    get parentsStores(): CustomStore<Record<string, never>, StateTree>[] | undefined {
        this.extensionOptions.childId = this.extendedStore.$id

        if (!this._parentsStores.length) {
            this.buildParentStores()
        }

        return this._parentsStores
    }

    get propertiesToRename(): Record<string, string> | undefined {
        return this.extensionOptions.propertiesToRename
    }


    private addToCustomProperties(propertyName: string): void {
        if (!isProd) {
            this.extendedStore._customProperties = this.extendedStore._customProperties ?? new Set<string>()
                ; (this.extendedStore._customProperties as Set<string>).add(propertyName)
        }
    }

    private augmentStore(): void {
        this.extendedStore.resetParentStores = () => { this.resetParentStores() }

        // using $onResetStore (pinia-plugin-state-snapshots hook) to reset parent stores when the store is reset
        if (typeof this.extendedStore.$onResetStore === 'function') {
            this.extendedStore.$onResetStore(() => { this.resetParentStores() })
        }
    }

    private buildAndAddParentStore(store: ParentStoreInterface): void {
        // The subscription orchestrator omits the Pinia plugin context; _p identifies this store's own Pinia.
        const pinia = this.extendedStore._p as Pinia | undefined
        if (!pinia || !isRef(pinia.state)) {
            throw new Error(`[${pluginName}] Cannot determine the Pinia instance for "${this.extendedStore.$id}".`)
        }
        const previousStates = new Map(
            Object.entries(pinia.state.value).map(([id, state]) => [id, new Set(Object.keys(state))])
        )
        const parentStore = store.build(this.extensionOptions.childId ?? '') as CustomStore<Record<string, never>, StateTree>
        this._parentsStores.push(parentStore)
        this._parentStateKeysBeforeBuild.set(parentStore.$id, previousStates.get(parentStore.$id) ?? new Set())
        if (store?.options && !this._parentsStoresOptionsMap.has(parentStore.$id)) {
            this._parentsStoresOptionsMap.set(parentStore.$id, store.options)
        }
    }

    private buildParentStores(): void {
        if (typeof this.extensionOptions.parentsStores !== 'object') {
            return
        }

        if (Array.isArray(this.extensionOptions.parentsStores)) {
            this.extensionOptions.parentsStores.forEach(store => {
                this.buildAndAddParentStore(store)
            })
            return
        }

        Object.entries(this.extensionOptions.parentsStores).forEach(([key, store]) => {
            this.buildAndAddParentStore(new ParentStore(key, store as ParentStoreType))
        })
    }

    private createComputed(store: DynamicStore, key: string) {
        const isObject = typeof store[key] === 'object'

        return computed({
            get: () => {
                return this.getValue(store[key]) as unknown
            },
            set: (value: unknown) => {
                if (isObject && isRef(store[key])) {
                    store[key].value = value
                } else {
                    store[key] = value
                }
            }
        })
    }

    /**
     * Duplicates storeToExtend to extendedStore
     * @param storeToExtend
     */
    private duplicateStore(storeToExtend: DynamicStore, parentStoreOptions?: ParentStoreOptions): void {
        Object.keys(storeToExtend).forEach((key: string) => {
            // Skip keys that have a denied first character : ['_', '$']
            if (this.hasDeniedFirstChar(key)) { return }

            const typeOfProperty = typeof storeToExtend[key]
            if (this.storeHas(key)) {
                if (
                    typeOfProperty !== 'function' && this.stateHas(key)
                    && Object.prototype.hasOwnProperty.call(storeToExtend.$state, key)
                ) return
                if (
                    (this.extendedActions.has(key) || parentStoreOptions?.actionsToExtends?.includes(key))
                    && typeOfProperty === 'function'
                ) {
                    this.extendsAction(storeToExtend, key)
                } else {
                    console.warn(`[${pluginName}]
Action "${key}" of "${storeToExtend.$id ?? 'unknown store'}" is not extended cause its all ready exists in the extended store.`,
                        `
Use the ParentStoreOptions : "actionsToExtends" option, to extend this action, or "actionsToRename" option to rename it.`
                    )
                }
            } else {
                const childStoreActionName = this.getActionNameForChildStore(key, parentStoreOptions)
                if (typeOfProperty === 'function') {
                    this.extendedStore[childStoreActionName] = storeToExtend[key]
                    this.addToCustomProperties(childStoreActionName)
                } else if (typeOfProperty === 'object' && !Array.isArray(storeToExtend[key])) {
                    this.extendedStore[childStoreActionName] = this.createComputed(storeToExtend, key)
                    this.addToCustomProperties(childStoreActionName)
                } else {
                    this.extendedStore[childStoreActionName] = toRef(storeToExtend, key)
                }
            }
        })
    }

    /**
     * Extends storeToExtend's action to extendedStore
     * @param storeToExtend
     * @param key
     */
    private extendsAction(storeToExtend: DynamicStore, key: string): void {
        try {
            const parentAction = storeToExtend[key] as (...args: unknown[]) => unknown
            const childAction = this.extendedStore[key] as (...args: unknown[]) => unknown

            if (this.isOptionApi()) {
                this.extendedStore[key] = function (this: DynamicStore, ...args: unknown[]) {
                    parentAction.apply(this, args)
                    childAction.apply(this, args)
                }
            } else {
                this.extendedStore[key] = (...args: unknown[]) => {
                    parentAction(...args)
                    childAction(...args)
                }
            }
        } catch (error) {
            this.reportError(
                this._store,
                `debug:parentsStore:${storeToExtend.$id}:extendsAction:${key}:error`,
                error
            )
        }
    }

    private extendsState(storeToExtend: DynamicStore, parentStoreOptions?: ParentStoreOptions) {
        Object.keys(storeToExtend.$state).forEach((key: string) => {
            if (this.hasDeniedFirstChar(key[0] ?? '')) return

            const childStoreKey = this.getPropertyNameForChildState(key, parentStoreOptions)
            const state = this.state as DynamicState
            const childHasState = this.stateHas(childStoreKey)
            const parentStateKeys = this._parentStateKeysBeforeBuild.get(storeToExtend.$id)
            const parentHasState = parentStateKeys?.has(key) || inheritedStatePresence.get(storeToExtend)?.has(key)
            const childStoreValue = toRaw(this.extendedStore)[childStoreKey]
            const childStateValue = toRaw(state)[childStoreKey]
            // Options stores without state() expose preloaded keys as refs to their state.
            const declaredSetupProperty = !this._isOptionsStore && this._initialStoreKeys.has(childStoreKey) && (
                childStoreValue === childStateValue || !isRef(childStoreValue) || 'effect' in childStoreValue
            )
            const isCollision = childHasState && (
                this._inheritedStateKeys.has(childStoreKey)
                || this.extensionOptions.childStatePriority?.includes(childStoreKey)
                || declaredSetupProperty
                || !parentStateKeys
            )
            if (isCollision) {
                console.warn(`[${pluginName}]
State property "${childStoreKey}" of "${storeToExtend.$id ?? 'unknown store'}" is not extended cause its all ready exists in the extended store.`,
                    `\nUse the ParentStoreOptions: "propertiesToRename" option to rename it.`
                )
                return
            }

            if (childHasState && parentStateKeys && !parentHasState) {
                const parentState = storeToExtend.$state as DynamicState
                parentState[key] = state[childStoreKey]
            }
            this.extendedStore[childStoreKey] = state[childStoreKey] = toRef(storeToExtend.$state as DynamicState, key)
            this._inheritedStateKeys.add(childStoreKey)
            if (childHasState || parentHasState) {
                const inheritedKeys = inheritedStatePresence.get(this.extendedStore) ?? new Set<string>()
                inheritedKeys.add(childStoreKey)
                inheritedStatePresence.set(this.extendedStore, inheritedKeys)
            }
            this.addToCustomProperties(childStoreKey)
        })
    }

    /**
     * Extends to store stores list in parentsStores property
     */
    private extendsStore(): void {
        const storeToExtend = this.parentsStores

        if (!storeToExtend?.length) { return }
        const extendedStores: string[] = []
        try {
            storeToExtend.forEach((ste) => {
                try {
                    if (ste?.$state) {
                        const parentStore = ste as DynamicStore
                        const parentStoreOptions = this._parentsStoresOptionsMap.get(parentStore.$id)
                        this.duplicateStore(parentStore, parentStoreOptions)
                        this.extendsState(parentStore, parentStoreOptions)
                        extendedStores.push(parentStore.$id)
                    }
                } catch (error) {
                    this.reportError(this._store, `debug:extends:parentsStores:${ste?.$id}:error`, error)
                }
            })
            this.emit(this._store, 'debug:parentsStores:extended', () => ({
                extendedStores
            }))
        } catch (error) {
            this.reportError(this._store, 'debug:parentsStores:extended:error', error)
        }
    }

    private getActionNameForChildStore(
        parentStoreActionName: string,
        parentStoreOptions?: ParentStoreOptions
    ): string {
        if (parentStoreOptions?.actionsToRename?.[parentStoreActionName]) {
            return parentStoreOptions.actionsToRename[parentStoreActionName]
        }

        if (this.actionsToRename?.[parentStoreActionName]) {
            return this.actionsToRename[parentStoreActionName]
        }

        return parentStoreActionName
    }

    private getPropertyNameForChildState(
        property: string,
        parentsStoresOptions?: ParentStoreOptions
    ): string {
        if (parentsStoresOptions?.propertiesToRename && parentsStoresOptions.propertiesToRename[property]) {
            return parentsStoresOptions.propertiesToRename[property]
        }

        if (this.propertiesToRename?.[property]) {
            return this.propertiesToRename[property]
        }

        return property
    }

    protected static hasRequiredKeys(options: Record<string, unknown>): boolean {
        return !isEmpty(options?.parentsStores)
    }

    protected override init(): void {
        this._initialStoreKeys = new Set(Object.keys(this.extendedStore))
        this._extendedActions = this.initExtendedActions()
        this.extendsStore()
        this.augmentStore()
    }

    private initExtendedActions(): Set<string> {
        return new Set<string>([...extendedActionsDefault, ...(this.extensionOptions?.actionsToExtends ?? [])])
    }

    private resetParentStores(): void {
        const parentStores = this.parentsStores
        if (Array.isArray(parentStores) && parentStores.length) {
            parentStores.forEach(store => {
                store?.$reset?.()
                this.emit(this._store, `debug:reset:parentStore:${store.$id}`, () => ({
                    $state: store.$state
                }))
            })
        }
    }
}