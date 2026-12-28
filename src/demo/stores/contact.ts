import { useErrorsStore } from "../../stores/errors";
import { useContactInformationStore } from "../../stores/contactInformation";
import { useIdentityStore } from "../../stores/identity"
import { useResourceIdStore } from "../../stores/resourceId";
import { computed } from "vue";
import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription";
import { isEmpty } from "pinia-plugin-subscription/helpers";

import type { Contact } from "../models/contact"
import type { ContactInformationStore, ErrorsState, ErrorsStore, IdentityState, ResourceId } from "../../types";


export interface ContactStore extends Omit<ContactInformationStore, 'setData'>, ErrorsStore {
    contact: Contact
    setData: (data: Partial<ContactState>) => void
}

export interface ContactState extends Contact, ErrorsState, IdentityState, ResourceId {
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
                lastname: store.lastname,
                mobilePhone: store.mobilePhone,
                instagram: store.instagram,
                twitter: store.twitter
            }
        })

        const instagram = computed({
            get() {
                const store = getStore()
                return store.getContactInformationValue('instagram')
            },
            set(value: string) {
                const store = getStore()
                store.addContactInformation('instagram', 'socialMedia', value)
            }
        })

        const twitter = computed({
            get() {
                const store = getStore()
                return store.getContactInformationValue('twitter')
            },
            set(value: string) {
                const store = getStore()
                store.addContactInformation('twitter', 'socialMedia', value)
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
            if (data.instagram) {
                instagram.value = data.instagram
            }
            if (data.twitter) {
                twitter.value = data.twitter
            }
        }

        return {
            contact,
            instagram,
            setData,
            twitter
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