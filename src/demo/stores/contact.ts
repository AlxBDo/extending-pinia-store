import { useErrorsStore } from "../../stores/errors";
import { useContactInformationStore } from "../../stores/contactInformation";
import { useIdentityStore } from "../../stores/identity"
import { IdentityState } from "../../types/identity"
import { useResourceIdStore } from "../../stores/resourceId";
import ParentStore from "../../plugins/parentStore"
import { computed } from "vue";
import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription";
import { isEmpty } from "pinia-plugin-subscription/helpers";

import type { Contact } from "../models/contact"
import type { ErrorsStore } from "../../types/error";
import type { ResourceId } from "../../types/resourceId";
import { ContactInformationState, ContactInformationStore } from "../../types/contactInformation";
import type { ErrorsState } from "../../types/error";


interface ItemStore {
    setData: (data: Partial<ContactState>) => void
}

export interface ContactStore extends Omit<ContactInformationStore, 'setData'>, ErrorsStore, ItemStore {
    contact: Contact
}

export interface ContactState extends ContactInformationState, ErrorsState, IdentityState, ResourceId {
}


export const useContactStore = (id?: string) => defineAStoreCtx<ContactStore, ContactState>(
    id ?? 'contact',
    (ctx) => {
        const contact = computed(() => {
            const store = getStore()

            return {
                '@id': store['@id'],
                id: store.id,
                email: store.email,
                firstname: store.firstname,
                lastname: store.lastname
            }
        })

        function getStore() {
            return getEnhancedStore<ContactStore & ContactState>(ctx)
        }

        function setData(data: Partial<ContactState>, strictValidation: boolean = true) {
            if (isEmpty(data.email) && strictValidation) {
                const store = getStore()
                store.addError({ id: id + '-email', message: 'Email is required' })
            }
        }

        return {
            contact,
            setData
        }
    },
    {
        actionsToExtends: ['setData'],
        parentsStores: {
            [`${id}ResourceId`]: useResourceIdStore,
            [`${id}ContactInformation`]: useContactInformationStore,
            [`${id}Identity`]: useIdentityStore,
            [`${id}Errors`]: useErrorsStore
        }
    }
)()