import { defineAStore } from "pinia-plugin-subscription"
import { createParentStore } from "../../utils/parentStoreFactory"
import { useCollectionStore } from "../../stores/collection"

import type { List } from "../models/list"
import type { CollectionStoreMethods, SearchCollectionCriteria } from "../../types/collection"


export interface ListsStoreMethods extends Omit<CollectionStoreMethods, 'getItems' | 'setItems'> {
    addList: (list: List) => void
    getLists: (criteria?: SearchCollectionCriteria) => List[]
    setLists: (lists: List[]) => void
}

export interface ListsState { lists: List[] }


export const useListsStore = (id?: string) => defineAStore<ListsStoreMethods, ListsState>(
    id ?? 'lists',
    () => ({}),
    {
        parentsStores: [
            createParentStore(
                `${id ?? 'lists'}CollectionStore`,
                useCollectionStore,
                {
                    actionsToRename: { addItem: 'addList', getItems: 'getLists', setItems: 'setLists' },
                    propertiesToRename: { items: 'lists' }
                }
            )
        ]
    }
)()