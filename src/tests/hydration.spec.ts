import { computed, createApp, reactive, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createPlugin, defineAStore } from 'pinia-plugin-subscription'
import { describe, expect, it, vi } from 'vitest'
import ExtendsPiniaStore from '../plugins/ExtendsPiniaStore'
import { useCollectionStore } from '../stores/collection'
import { createParentStore } from '../utils/parentStoreFactory'

function createTestPinia() {
  const pinia = createPinia()
  pinia.use(createPlugin([ExtendsPiniaStore]))
  createApp({}).use(pinia)
  setActivePinia(pinia)
  return pinia
}

function createChild(rename: boolean, optionsStore = false, childStatePriority: string[] = []) {
  const options = {
    parentsStores: [
      createParentStore('collection-', useCollectionStore, {
        propertiesToRename: rename ? { items: 'lists' } : undefined
      })
    ],
    childStatePriority
  }
  return optionsStore
    ? defineAStore('child', { state: () => ({}) }, options)
    : defineAStore('child', () => ({}), options)
}

describe('inherited state hydration', () => {
  it.each([
    [true, false], [false, false], [true, true], [false, true]
  ])('restores serialized state (renamed: %s, Options: %s)', (rename, optionsStore) => {
    const key = rename ? 'lists' : 'items'
    const server = createTestPinia()
    const useChild = createChild(rename, optionsStore)
    const serverChild = useChild()
    serverChild.setItems([{ id: 'server' }])
    const serialized = JSON.stringify(server.state.value)

    const client = createTestPinia()
    client.state.value = JSON.parse(serialized)
    const child = useChild()
    const parent = useCollectionStore('collection-child')

    expect(child[key]).toEqual([{ id: 'server' }])
    expect(child.$state[key]).toEqual([{ id: 'server' }])
    child.setItems([{ id: 'action' }])
    expect(child[key]).toEqual([{ id: 'action' }])
    expect(child.$state[key]).toEqual([{ id: 'action' }])
    child[key] = [{ id: 'child' }]
    expect(parent.items).toEqual([{ id: 'child' }])
    child.$state[key] = [{ id: 'state' }]
    expect(parent.items).toEqual([{ id: 'state' }])
    parent.items = [{ id: 'parent' }]
    expect(child[key]).toEqual([{ id: 'parent' }])
    expect(child.$state[key]).toEqual([{ id: 'parent' }])
  })

  it.each([true, false])('prefers a preloaded parent when values diverge (renamed: %s)', (rename) => {
    const key = rename ? 'lists' : 'items'
    const pinia = createTestPinia()
    pinia.state.value = {
      child: { [key]: [{ id: 'child' }] },
      'collection-child': { items: [{ id: 'parent' }] }
    }
    const child = createChild(rename)()
    expect(child[key]).toEqual([{ id: 'parent' }])
    expect(child.$state[key]).toEqual([{ id: 'parent' }])
  })

  it.each([true, false])('preserves an inherited value preloaded only on the child (Options: %s)', (optionsStore) => {
    const pinia = createTestPinia()
    pinia.state.value = { child: { lists: [{ id: 'child' }] } }
    const child = createChild(true, optionsStore)()
    const parent = useCollectionStore('collection-child')
    expect(child.lists).toEqual([{ id: 'child' }])
    expect(parent.items).toEqual([{ id: 'child' }])
    child.setItems([{ id: 'updated' }])
    expect(child.$state.lists).toEqual([{ id: 'updated' }])
  })

  it('uses the parent when only its state was preloaded', () => {
    const pinia = createTestPinia()
    pinia.state.value = { 'collection-child': { items: [{ id: 'parent' }] } }
    const child = createChild(true)()
    expect(child.lists).toEqual([{ id: 'parent' }])
    child.lists = [{ id: 'child' }]
    expect(useCollectionStore('collection-child').items).toEqual([{ id: 'child' }])
  })

  it('retains a preloaded ancestor value when an intermediate parent is created', () => {
    const pinia = createTestPinia()
    pinia.state.value = {
      child: { lists: [{ id: 'child' }] },
      'base-middle-child': { items: [{ id: 'ancestor' }] }
    }
    const useMiddle = (id: string) => defineAStore(id, () => ({}), {
      parentsStores: [createParentStore('base-', useCollectionStore)]
    })()
    const useChild = defineAStore('child', () => ({}), {
      parentsStores: [createParentStore('middle-', useMiddle, {
        propertiesToRename: { items: 'lists' }
      })]
    })
    const child = useChild()
    expect(child.lists).toEqual([{ id: 'ancestor' }])
    child.setItems([{ id: 'updated' }])
    expect(useCollectionStore('base-middle-child').items).toEqual([{ id: 'updated' }])
  })

  it('keeps state explicitly declared by a setup child, including after hydration', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const pinia = createTestPinia()
      pinia.state.value = {
        child: { lists: [{ id: 'child' }] },
        'collection-child': { items: [{ id: 'parent' }] }
      }
      const useChild = defineAStore('child', () => ({ lists: ref([{ id: 'default' }]) }), {
        parentsStores: [createParentStore('collection-', useCollectionStore, {
          propertiesToRename: { items: 'lists' }
        })]
      })
      const child = useChild()
      child.setItems([{ id: 'updated-parent' }])
      expect(child.lists).toEqual([{ id: 'child' }])
      expect(child.$state.lists).toEqual([{ id: 'child' }])
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it.each(['reactive', 'computed'])('protects a setup %s property against hydrated collisions', (kind) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const pinia = createTestPinia()
      pinia.state.value = {
        child: { lists: [{ id: 'child' }] },
        'collection-child': { items: [{ id: 'parent' }] }
      }
      const useChild = defineAStore('child', () => {
        const lists = kind === 'reactive'
          ? reactive([{ id: 'default' }])
          : computed({ get: () => [{ id: 'computed' }], set: () => {} })
        return { lists }
      }, {
        parentsStores: [createParentStore('collection-', useCollectionStore, {
          propertiesToRename: { items: 'lists' }
        })]
      })
      const child = useChild()
      child.setItems([{ id: 'updated-parent' }])
      expect(child.lists).toEqual([{ id: kind === 'reactive' ? 'child' : 'computed' }])
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it('lets an Options child explicitly keep a colliding state key', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const pinia = createTestPinia()
      pinia.state.value = {
        child: { lists: [{ id: 'child' }] },
        'collection-child': { items: [{ id: 'parent' }] }
      }
      const useChild = defineAStore('child', { state: () => ({ lists: [{ id: 'default' }] }) }, {
        parentsStores: [createParentStore('collection-', useCollectionStore, {
          propertiesToRename: { items: 'lists' }
        })],
        childStatePriority: ['lists']
      })
      const child = useChild()
      child.setItems([{ id: 'updated-parent' }])
      expect(child.lists).toEqual([{ id: 'child' }])
      expect(child.$state.lists).toEqual([{ id: 'child' }])
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it('prefers a preloaded parent for an actual Options collision by default', () => {
    const pinia = createTestPinia()
    pinia.state.value = {
      child: { lists: [{ id: 'child' }] },
      'collection-child': { items: [{ id: 'parent' }] }
    }
    const useChild = defineAStore('child', { state: () => ({ lists: [{ id: 'default' }] }) }, {
      parentsStores: [createParentStore('collection-', useCollectionStore, {
        propertiesToRename: { items: 'lists' }
      })]
    })
    const child = useChild()
    expect(child.lists).toEqual([{ id: 'parent' }])
    child.setItems([{ id: 'updated' }])
    expect(child.$state.lists).toEqual([{ id: 'updated' }])
  })

  it('restores inherited state for an Options store without a state factory', () => {
    const pinia = createTestPinia()
    pinia.state.value = {
      child: { lists: [{ id: 'child' }] },
      'collection-child': { items: [{ id: 'parent' }] }
    }
    const useChild = defineAStore('child', { actions: {} }, {
      parentsStores: [createParentStore('collection-', useCollectionStore, {
        propertiesToRename: { items: 'lists' }
      })]
    })
    const child = useChild()
    expect(child.lists).toEqual([{ id: 'parent' }])
    child.setItems([{ id: 'updated' }])
    expect(child.$state.lists).toEqual([{ id: 'updated' }])
  })

  it('restores ref-valued preloaded state for an Options store without a state factory', () => {
    const pinia = createTestPinia()
    pinia.state.value = {
      child: { lists: ref([{ id: 'child' }]) },
      'collection-child': { items: [{ id: 'parent' }] }
    }
    const useChild = defineAStore('child', { actions: {} }, {
      parentsStores: [createParentStore('collection-', useCollectionStore, {
        propertiesToRename: { items: 'lists' }
      })]
    })
    const child = useChild()
    expect(child.lists).toEqual([{ id: 'parent' }])
    child.setItems([{ id: 'updated' }])
    expect(child.$state.lists).toEqual([{ id: 'updated' }])
  })

  it('retains and links an Options collision when the parent has no prior state', () => {
    createTestPinia()
    const useChild = defineAStore('child', { state: () => ({ lists: [{ id: 'child' }] }) }, {
      parentsStores: [createParentStore('collection-', useCollectionStore, {
        propertiesToRename: { items: 'lists' }
      })]
    })
    const child = useChild()
    const parent = useCollectionStore('collection-child')
    expect(parent.items).toEqual([{ id: 'child' }])
    child.setItems([{ id: 'updated' }])
    expect(child.lists).toEqual([{ id: 'updated' }])
  })

  it('does not replace an inherited key with another parent', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const pinia = createTestPinia()
      pinia.state.value = {
        child: { lists: [{ id: 'first' }] },
        'first-child': { items: [{ id: 'first' }] },
        'second-child': { items: [{ id: 'second' }] }
      }
      const useChild = defineAStore('child', () => ({}), {
        parentsStores: [
          createParentStore('first-', useCollectionStore, { propertiesToRename: { items: 'lists' } }),
          createParentStore('second-', useCollectionStore, { propertiesToRename: { items: 'lists' } })
        ]
      })
      const child = useChild()
      expect(child.lists).toEqual([{ id: 'first' }])
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})
