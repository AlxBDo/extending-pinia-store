import { type IItemStore, useItemStore, type IItemStoreState } from "./item";
import type { ExtendedState } from "../../types/store";
import type { List } from "../models/list";
import { useCollectionStore } from "../../stores/collection";
import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription";
import { type Ref, ref } from "vue";
import type { User } from "../models/user";
import ParentStore from "../../plugins/parentStore";
import type { ListTypes } from "../../types/list";
import type { Item } from "../models/item";
import type { CollectionState, CollectionStoreMethods } from "../../types/collection";


export interface ListStoreState extends IItemStoreState, ExtendedState, CollectionState<Item>, Omit<List, 'items'> {
    guest?: Ref<User[]> | User[]
    owner?: Ref<User> | User
}
export type ListStoreMethods = CollectionStoreMethods & IItemStore & { setData: (data: ListStoreState) => void }


export const useListStore = (id: string | number) => defineAStoreCtx<CollectionStoreMethods, ListStoreState>(
    `list-${id}`,
    (ctx) => {
        const guest = ref<User[]>([])
        const owner = ref<User>()
        const type = ref<ListTypes>()

        function setData(data: ListStoreState) {
            if (data.guest) { guest.value = Array.isArray(data.guest) ? data.guest : data.guest?.value; }

            if (data.items) {
                const collectionStore = getEnhancedStore<CollectionStoreMethods & CollectionState<Item>>(ctx)
                collectionStore.setItems(data.items as Record<string, unknown>[])
            }

            if (data.owner) { owner.value = (data.owner as Ref)?.value ?? data.owner; }

            if (data.type) { type.value = data.type }
        }

        return {
            guest,
            owner,
            type,
            setData
        }
    },
    {
        actionsToExtends: ['setData'],
        actionsToRename: { test: 'renamedTest' },
        parentsStores: [new ParentStore('listItem', useItemStore), new ParentStore('listItems', useCollectionStore)]
    }
)()
