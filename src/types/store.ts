import type { StateTree, Store } from "pinia";
import type { Ref } from "vue";
import type { CustomStore } from "pinia-plugin-subscription/types";
import type { ParentStore, ParentStoreInterface } from "./plugin";


export interface ExtendedStoreActions {
    resetParentStores: () => void
}

export interface ExtendedStoreOptions {
    actionsToExtends?: string[]
    actionsToRename?: Record<string, string>
    childId?: string
    parentsStores?: ParentStoreInterface[] | { [key: string]: ParentStore }
    propertiesToRename?: Record<string, string>
    childStatePriority?: string[]
}

export interface ExtendedState {
    isExtended?: boolean | Ref<boolean | undefined>
    isOptionApi?: boolean | Ref<boolean | undefined>
}

export type ExtendedStore<
    TStore extends object = Record<string, never>,
    TState extends StateTree = StateTree
> = CustomStore<TStore, TState> & ExtendedStoreOptions & ExtendedStoreActions

export type ParentStoreOptions = Omit<ExtendedStoreOptions, 'childId' | 'parentsStores' | 'childStatePriority'>

/**
 * Store instance whose state and actions include those inherited from its parent stores.
 */
export type ExtendedStoreInstance<
    TState extends StateTree,
    TActions extends object,
    TGetters extends object = {}
> = Store<string, TState> & TGetters & TActions & ExtendedStoreActions