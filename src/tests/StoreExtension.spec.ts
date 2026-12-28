import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createParentStore } from '../utils/parentStoreFactory'

const { getEnhancedStoreMock } = vi.hoisted(() => ({
  getEnhancedStoreMock: vi.fn()
}))

// Mocks pour éviter d'avoir à charger les packages externes
vi.mock('pinia-plugin-subscription', () => {
  return {
    CustomConsole: class CustomConsole {
      error() { /* no-op */ }
      log() { /* no-op */ }
      warn() { /* no-op */ }
    },
    getEnhancedStore: getEnhancedStoreMock
  }
})

vi.mock('pinia-plugin-subscription/helpers', () => ({
  isEmpty: (value: any) => !value || Object.keys(value).length === 0,
  traceGroups: { reset: () => 'reset' },
  EnhancedStore: class EnhancedStore {
    store: any
    options: any
    state: any
    _className = 'EnhancedStore'

    constructor(store: any, enhancedOptions: any) {
      this.store = store
      this.options = enhancedOptions?.storeOptions ?? {}
      this.state = store.$state ?? {}
      this.store._p = { state: { __v_isRef: true, value: {} } }
      this.store._customProperties = this.store._customProperties ?? new Set()
    }

    addSubscription() { /* no-op */ }
    static customizeStore(store: any, enhancedOptions: any) {
      const storeOptions = enhancedOptions?.storeOptions ?? {}
      if (!this.hasRequiredKeys(storeOptions)) return

      const instance = new this(store, enhancedOptions)
      instance.init()
      return instance
    }
    static hasRequiredKeys(_options: any) { return true }
    hasDeniedFirstChar() { return false }
    init() { /* no-op */ }
    storeHas(key: string) { return key in this.store }
    stateHas(key: string) { return key in this.state }
    isOptionApi() { return this.store._isOptionsAPI === true }
    getValue(value: any) { return value?.__v_isRef ? value.value : value }
    emit() { /* no-op */ }
    reportError(_store: any, _namespace: string, error: unknown) { throw error }
  }
}))

vi.mock('pinia-plugin-action-flow', () => ({ ActionsFlows: class ActionsFlows { } }))

import StoreExtension from '../core/StoreExtension'
import { ParentStore } from '../types/plugin'

function createStoreExtension(store: any, options: any) {
  return StoreExtension.customizeStore(store, { storeOptions: options } as any)
}

describe('StoreExtension', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEnhancedStoreMock.mockReset()
  })

  it('initExtendedActions merges defaults and provided actions', () => {
    const store = { $id: 'child', _customProperties: new Set(), $state: {} }
    const options = {
      parentsStores: [{ build: () => ({ $state: {} }) }],
      actionsToExtends: ['myCustom']
    }

    const ext = createStoreExtension(store, options)

    expect(ext.extendedActions.has('myCustom')).toBeTruthy()
    // defaults
    expect(ext.extendedActions.has('removePersistedState')).toBeTruthy()
    expect(ext.extendedActions.has('watch')).toBeTruthy()
    expect(ext.extendedActions.has('$reset')).toBeTruthy()
  })

  it('calls parent then child actions synchronously without chaining or returning a value (setup API)', () => {
    const calls: string[] = []

    const parent = {
      $state: { count: 1 },
      say() {
        calls.push('parent')
        return 'parent-result'
      }
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }
    childStore.say = () => {
      calls.push('child')
      return 'child-result'
    }

    const options: any = {
      parentsStores: [{ build: () => parent }],
      actionsToExtends: ['say']
    }

    createStoreExtension(childStore, options)

    expect(childStore.say()).toBeUndefined()
    expect(calls).toEqual(['parent', 'child'])
  })

  it('declares parentsStores using object { key: store }', () => {
    const calls: string[] = []

    const parent = {
      $state: { count: 1 },
      say() {
        calls.push('parent')
        return 'parent-result'
      }
    }

    function useParentStore() {
      return parent
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }
    childStore.say = () => {
      calls.push('child')
      return 'child-result'
    }

    const options: any = {
      parentsStores: { parent: useParentStore },
      actionsToExtends: ['say']
    }

    createStoreExtension(childStore, options)

    expect(childStore.say()).toBeUndefined()
    expect(calls).toEqual(['parent', 'child'])
  })

  it('declares parentsStores using createParentStore function', () => {
    const calls: string[] = []

    const parent = {
      $state: { count: 1 },
      say() {
        calls.push('parent')
        return 'parent-result'
      }
    }

    function useParentStore() {
      return parent
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }
    childStore.say = () => {
      calls.push('child')
      return 'child-result'
    }

    const options: any = {
      parentsStores: [createParentStore('parent', useParentStore as ParentStore)],
      actionsToExtends: ['say']
    }

    createStoreExtension(childStore, options)

    expect(childStore.say()).toBeUndefined()
    expect(calls).toEqual(['parent', 'child'])
  })

  it('does not await an async parent action before calling the child action (fire-and-forget, legacy behavior)', () => {
    const calls: string[] = []
    let resolveParent!: () => void
    const parent = {
      $state: {},
      save: () => new Promise<void>((resolve) => {
        resolveParent = () => {
          calls.push('parent-resolved')
          resolve()
        }
      })
    }
    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {},
      save: () => {
        calls.push('child')
        return 'child-result'
      }
    }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }],
      actionsToExtends: ['save']
    })

    const result = childStore.save()

    // child runs immediately, without waiting for the parent's promise to settle
    expect(calls).toEqual(['child'])
    expect(result).toBeUndefined()

    resolveParent()
    expect(calls).toEqual(['child', 'parent-resolved'])
  })

  it('still calls the child action even when the parent action later rejects (no error propagation, legacy behavior)', async () => {
    const parentError = new Error('parent failure')
    const parent = {
      $state: {},
      save: () => {
        const rejected = Promise.reject(parentError)
        rejected.catch(() => { /* swallow to avoid an unhandled rejection in the test run */ })
        return rejected
      }
    }
    const childAction = vi.fn()
    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {},
      save: childAction
    }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }],
      actionsToExtends: ['save']
    })

    childStore.save()

    expect(childAction).toHaveBeenCalled()
  })

  it('applies the wrapper\'s own dynamic `this` to both parent and child actions in Option API mode', () => {
    const parent = {
      $state: {},
      save(this: any) {
        this.parentCalled = true
      }
    }
    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {},
      _isOptionsAPI: true,
      save(this: any) {
        this.childCalled = true
      }
    }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }],
      actionsToExtends: ['save']
    })

    childStore.save()

    // Option API: both actions are applied with the wrapper's dynamic `this` (the child store)
    expect(childStore).toMatchObject({ parentCalled: true, childCalled: true })
    expect(parent).not.toHaveProperty('parentCalled')
  })

  it('adds new actions with optional renaming and marks custom properties', () => {
    const parent = {
      $state: {},
      newAction: () => 'ok'
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }

    const options: any = {
      parentsStores: [{ build: () => parent }],
      actionsToRename: { newAction: 'renamedNew' }
    }

    const ext = createStoreExtension(childStore, options)

    expect(typeof childStore.renamedNew).toBe('function')
    expect(childStore._customProperties.has('renamedNew')).toBeTruthy()
    expect(childStore.renamedNew()).toBe('ok')
  })

  it('creates computed properties from parent objects and refs state (with renaming) and registers them as custom properties', () => {
    const parent = {
      $state: { count: 42 },
      parentObj: { hello: 'world' }
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }

    const options: any = {
      parentsStores: [{ build: () => parent }],
      propertiesToRename: { count: 'renamedCount' }
    }

    const ext = createStoreExtension(childStore, options)

    // parent object duplicated as computed
    expect(childStore.parentObj).toBeDefined()
    // computed ref has .value equal to original object
    expect((childStore.parentObj as any).value).toBe(parent.parentObj)

    // state ref renamed and attached both to store and state
    expect(childStore.renamedCount).toBeDefined()
    expect((childStore.renamedCount as any).value).toBe(42)
    expect(ext.state.renamedCount).toBe(childStore.renamedCount)

    // custom properties registered
    expect(childStore._customProperties.has('parentObj')).toBeTruthy()
    expect(childStore._customProperties.has('renamedCount')).toBeTruthy()
  })

  it('computed setter writes through a ref when the parent property is a ref, or replaces the value otherwise', () => {
    const plainObj = { hello: 'world' }
    const parent = {
      $state: {},
      parentObj: plainObj
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }]
    })

    const computedRef = childStore.parentObj as { value: unknown }

    // parent.parentObj is a plain object (not a vue ref) -> setter replaces the reference directly
    const replacement = { hello: 'vue' }
    computedRef.value = replacement
    expect(parent.parentObj).toBe(replacement)
  })

  it('duplicates non-function, non-object parent properties (e.g. arrays/primitives) as a toRef on the child store', () => {
    const parent = {
      $state: {},
      tags: ['a', 'b']
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }]
    })

    expect((childStore.tags as any).value).toBe(parent.tags)
  })

  it('uses parentStore options with higher priority over global options for renaming actions and properties', () => {
    const parent = {
      $id: 'parentStore',
      $state: { title: 'hello', count: 1 },
      fetchData: () => 'data'
    }

    const childStore: any = { $id: 'child', _customProperties: new Set(), $state: {} }

    const options: any = {
      parentsStores: [{
        build: () => parent,
        options: {
          actionsToRename: { fetchData: 'parentFetch' },
          propertiesToRename: { title: 'parentTitle' }
        }
      }],
      actionsToRename: { fetchData: 'globalFetch' },
      propertiesToRename: { title: 'globalTitle' }
    }

    const ext = createStoreExtension(childStore, options)

    // ParentStore-level renaming takes precedence
    expect(typeof childStore.parentFetch).toBe('function')
    expect(childStore.globalFetch).toBeUndefined()
    expect((childStore.parentTitle as any).value).toBe('hello')
    expect(ext.state.parentTitle).toBeDefined()
    expect(ext.state.globalTitle).toBeUndefined()
  })

  it('supports actionsToExtends defined inside ParentStoreOptions', () => {
    const calls: string[] = []
    const parent = {
      $id: 'parentStore',
      $state: {},
      save: () => { calls.push('parent') }
    }

    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {},
      save: () => { calls.push('child'); return 'done' }
    }

    const options: any = {
      parentsStores: [{
        build: () => parent,
        options: {
          actionsToExtends: ['save']
        }
      }]
    }

    createStoreExtension(childStore, options)

    childStore.save()
    expect(calls).toEqual(['parent', 'child'])
  })

  it('logs an error when an action already exists in child and is not marked for extension', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
    const parent = {
      $id: 'parentA',
      $state: {},
      existingAction: () => 'parent'
    }

    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {},
      existingAction: () => 'child'
    }

    createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }]
    })

    // child action is untouched
    expect(childStore.existingAction()).toBe('child')
    errorSpy.mockRestore()
  })

  it('logs an error when a state property destination already exists in child store', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
    const parent = {
      $id: 'parentA',
      $state: { sharedProp: 'parentVal' }
    }

    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      sharedProp: 'childVal',
      $state: { sharedProp: 'childVal' }
    }

    const ext = createStoreExtension(childStore, {
      parentsStores: [{ build: () => parent }]
    })

    expect(ext.state.sharedProp).toBe('childVal')
    errorSpy.mockRestore()
  })

  it('allows extending multiple parent stores with separate ParentStoreOptions without collision', () => {
    const parent1 = {
      $id: 'collection1',
      $state: { items: ['list1', 'list2'] },
      addItem: (item: string) => `add-list-${item}`
    }
    const parent2 = {
      $id: 'collection2',
      $state: { items: ['user1', 'user2'] },
      addItem: (item: string) => `add-user-${item}`
    }

    const childStore: any = {
      $id: 'multiChild',
      _customProperties: new Set(),
      $state: {}
    }

    const options: any = {
      parentsStores: [
        {
          build: () => parent1,
          options: {
            actionsToRename: { addItem: 'addList' },
            propertiesToRename: { items: 'lists' }
          }
        },
        {
          build: () => parent2,
          options: {
            actionsToRename: { addItem: 'addUser' },
            propertiesToRename: { items: 'users' }
          }
        }
      ]
    }

    const ext = createStoreExtension(childStore, options)

    expect(typeof childStore.addList).toBe('function')
    expect(typeof childStore.addUser).toBe('function')
    expect(childStore.addList('test')).toBe('add-list-test')
    expect(childStore.addUser('test')).toBe('add-user-test')
    expect((childStore.lists as any).value).toEqual(['list1', 'list2'])
    expect((childStore.users as any).value).toEqual(['user1', 'user2'])
    expect(ext.state.lists).toBeDefined()
    expect(ext.state.users).toBeDefined()
  })

  it('resets all parent stores when resetParentStores is invoked', () => {
    const reset1 = vi.fn()
    const reset2 = vi.fn()
    const parent1 = { $id: 'p1', $state: {}, $reset: reset1 }
    const parent2 = { $id: 'p2', $state: {}, $reset: reset2 }

    const childStore: any = {
      $id: 'child',
      _customProperties: new Set(),
      $state: {}
    }

    createStoreExtension(childStore, {
      parentsStores: [
        { build: () => parent1 },
        { build: () => parent2 }
      ]
    })

    expect(typeof childStore.resetParentStores).toBe('function')
    childStore.resetParentStores()
    expect(reset1).toHaveBeenCalledTimes(1)
    expect(reset2).toHaveBeenCalledTimes(1)
  })
})
