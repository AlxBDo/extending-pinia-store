import { computed } from "vue"
import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription"
import { createParentStore } from "../../utils/parentStoreFactory"
import { type ListsState, type ListsStoreMethods, useListsStore } from "./lists"
import { type ContactState, type ContactStore, useContactStore } from "./contact"
import { useWebUserStore } from "../../stores/webuser"
import type { User } from "../models/user"
import type { WebUserState } from "../../types/webuser"


export interface UserStore extends ContactStore, ListsStoreMethods {
    setData: (data: Partial<UserState>) => void
    user: User
}

export interface UserState extends ContactState, ListsState, WebUserState { }


export const useUserStore = (id?: string) => defineAStoreCtx<UserStore, ContactState & ListsState & WebUserState>(
    id ?? 'user',
    (ctx) => {
        const user = computed(() => ({
            ...(getEnhancedStore<ContactStore & ContactState>(ctx)?.contact ?? {}
            ),
            password: getEnhancedStore<ContactStore & WebUserState>(ctx)?.password
        }))


        function setData(data: ContactState & ListsState & WebUserState) {
            if (data.lists) { getEnhancedStore<ListsStoreMethods & ListsState>(ctx).lists = data.lists; }
        }

        return {
            setData,
            user
        }
    },
    {
        parentsStores: [
            createParentStore(`${id ?? 'user'}ContactStore`, useContactStore, { actionsToExtends: ['setData'] }),
            createParentStore(`${id ?? 'user'}ListsStore`, useListsStore),
            createParentStore(`${id ?? 'user'}WebUserStore`, useWebUserStore)
        ]
    }
)()