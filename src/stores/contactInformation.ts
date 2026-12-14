import { defineAStoreCtx, getEnhancedStore } from "pinia-plugin-subscription";
import { useCollectionStore } from './collection'
import ParentStore from '../plugins/parentStore'
import type { CollectionState } from '../types/collection'
import type { ContactInformation, ContactInformationState, ContactInformationStore, ContactInformationValue } from '../types/contactInformation'
import type { SearchCollectionCriteria } from '../types/collection'
import { computed } from "vue";

/**
 * Contact Information Store
 * Provides reactive access and management for contact information items such as email, phone, mobile phone and other contact details.
 */
export const useContactInformationStore = (
    id: string
) => defineAStoreCtx<ContactInformationStore, CollectionState<ContactInformation>>(id, (ctx) => {
    const email = computed({
        get: () => getContactInformationValue('email'),
        set: (value: string) => addEmail('email', value)
    })

    const mobilePhone = computed({
        get: () => getContactInformationValue('mobile-phone'),
        set: (value: string) => addMobilePhone('mobile-phone', value)
    })

    const phone = computed({
        get: () => getContactInformationValue('phone'),
        set: (value: string) => addPhone('phone', value)
    })


    /**
     * Add a contact information item
     * @param name The name of the contact information item
     * @param type The type of the contact information item (e.g., email, phone)
     * @param value The value of the contact information item
     * @param id Optional ID for the contact information item
     */
    function addContactInformation(name: string, type: string, value: ContactInformationValue, id?: number): void {
        getStore().setContactInformationItem({ id: id ?? name, name, type, value })
    }

    /**
     * Add an email contact information item
     * @param name The name of the contact information item
     * @param value The value of the email
     * @param id Optional ID for the contact information item
     */
    function addEmail(name: string, value: string, id?: number) {
        addContactInformation(name, 'email', value, id)
    }

    /**
     * Add a mobile phone contact information item
     * @param name The name of the contact information item
     * @param value The value of the mobile phone
     * @param id Optional ID for the contact information item
     */
    function addMobilePhone(name: string, value: string, id?: number) {
        addContactInformation(name, 'mobile-phone', value, id)
    }

    /**
     * Add a phone contact information item
     * @param name The name of the contact information item
     * @param value The value of the phone
     * @param id Optional ID for the contact information item
     */
    function addPhone(name: string, value: string, id?: number) {
        addContactInformation(name, 'phone', value, id)
    }

    /**
     * Get contact information items based on the search criteria
     * @param criteria The search criteria for contact information items
     * @returns A single contact information item, an array of items, or undefined if not found
     */
    function getContactInformation(criteria: SearchCollectionCriteria): ContactInformation | ContactInformation[] | undefined {
        return criteria.id
            ? getStore().getContactInformationItem(criteria)
            : getStore().getContactInformations(criteria)
    }

    /**
     * Get the value of a contact information item by its ID
     * @param id The ID of the contact information item
     * @returns The value of the contact information item, or undefined if not found
     */
    function getContactInformationValue(id: string): ContactInformationValue | undefined {
        return (getContactInformation({ id }) as ContactInformation | undefined)?.value
    }

    function getStore() {
        return getEnhancedStore<ContactInformationStore & CollectionState<ContactInformation>>(ctx)
    }

    /**
     * Set the contact information data
     * @param data The contact information state to set
     */
    function setData(data: ContactInformationState) {
        if (data.email) {
            addEmail('email', data.email)
        }
        if (data.mobilePhone) {
            addMobilePhone('mobile-phone', data.mobilePhone)
        }
        if (data.phone) {
            addPhone('phone', data.phone)
        }
    }


    return {
        addContactInformation,
        addEmail,
        addMobilePhone,
        addPhone,
        email,
        getContactInformation,
        getContactInformationValue,
        mobilePhone,
        phone,
        setData
    }
}, {
    overrideReset: true,
    parentsStores: [
        new ParentStore(
            `${id}ContactInformationCollectionStore`,
            useCollectionStore,
            {
                actionsToRename: {
                    addItem: 'setContactInformationItem',
                    getItem: 'getContactInformationItem',
                    getItems: 'getContactInformations',
                    removeItem: 'removeContactInformation',
                    setItems: 'setContactInformations',
                    updateItem: 'updateContactInformation'
                },
                propertiesToRename: {
                    items: 'contactInformations'
                }
            }
        )
    ]
})()