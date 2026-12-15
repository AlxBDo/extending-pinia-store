import { defineAStore } from "pinia-plugin-subscription"
import ParentStore from "../../plugins/parentStore"
import { useCollectionStore } from "../../stores/collection"

import type { List } from "../models/list"
import type { CollectionStoreMethods, SearchCollectionCriteria } from "../../types/collection"
import { WebUserState } from "../../types/webuser"


export interface ListsStoreMethods extends Omit<CollectionStoreMethods, 'getItems' | 'setItems'> {
    addList: (list: List) => void
    addUser: (user: WebUserState) => void
    getLists: (criteria?: SearchCollectionCriteria) => List[]
    getUsers: (criteria?: SearchCollectionCriteria) => WebUserState[]
    setLists: (lists: List[]) => void
    setUsers: (users: WebUserState[]) => void
}

export interface ListsState { lists: List[] }


export const useListsStore = (id?: string) => defineAStore<ListsStoreMethods, ListsState & { users: WebUserState[] }>(
    id ?? 'lists',
    () => ({}),
    {
        parentsStores: [
            new ParentStore(
                'listsCollection',
                useCollectionStore,
                {
                    actionsToRename: { addItem: 'addList', getItems: 'getLists', setItems: 'setLists' },
                    propertiesToRename: { items: 'lists' }
                }
            ),
            new ParentStore(
                (id ?? 'lists') + 'UserCollection',
                useCollectionStore,
                {
                    actionsToRename: { addItem: 'addUser', getItems: 'getUsers', setItems: 'setUsers' },
                    propertiesToRename: { items: 'users' }
                }
            )
        ]
    }
)()