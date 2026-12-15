import { ref } from "vue"
import { defineAStore } from "pinia-plugin-subscription";
import { arrayObjectFindAllBy, arrayObjectFindBy } from '../utils/object'
import type { Comparison } from "../types/comparison";
import type { SearchCollectionCriteria } from "../types/collection";


type CollectionItem = Record<string, unknown>

function getItemCriteria(item: CollectionItem): SearchCollectionCriteria {
    return item.id ? { id: item.id } : { '@id': item['@id'] }
}

/**
 * A Pinia store for managing a collection of items.
 */
export const useCollectionStore = (id?: string) => defineAStore(id ?? 'collectionStore', () => {
    const items = ref<CollectionItem[]>([])

    /**
     * Adds a new item to the collection. If an item with the same ID already exists, it will be updated instead.
     * @param item The collection item to add.
     * @returns void
     */
    function addItem(item: CollectionItem) {
        let foundedItem: CollectionItem | undefined

        if (item.id || item['@id']) {
            foundedItem = getItem(
                getItemCriteria(item)
            )

            if (foundedItem) {
                updateItem(item, foundedItem)
                return
            }
        }

        items.value.push(item)
    }

    /**
     * Clears all items from the collection.
     * @returns void
     */
    function clear() {
        items.value = []
    }

    /**
     * Retrieves a single item from the collection that matches the given criteria.
     * @param criteria The criteria to match against.
     * @returns The matching collection item, or undefined if no match is found.
     */
    function getItem(criteria: Partial<CollectionItem>): CollectionItem | undefined {
        return arrayObjectFindBy<CollectionItem>(
            items.value,
            criteria
        )
    }

    /**
     * Retrieves all items from the collection that match the given criteria.
     * @param criteria The criteria to match against.
     * @param comparisonMode The comparison mode to use (default is 'strict').
     * @returns An array of matching collection items.
     */
    function getItems(criteria?: Partial<CollectionItem>, comparisonMode: Comparison = 'strict'): CollectionItem[] {
        if (!criteria) {
            return items.value
        }

        return arrayObjectFindAllBy<CollectionItem>(
            items.value,
            criteria,
            comparisonMode
        )
    }

    /**
     * Removes an item from the collection.
     * @param item The collection item to remove.
     * @param comparisonProperty The property to use for comparison (default is 'id').
     * @returns void
     */
    function removeItem(item: CollectionItem, comparisonProperty: keyof CollectionItem = 'id') {
        if (!item[comparisonProperty]) {
            throw new Error(`Cannot remove item: missing comparison property '${comparisonProperty}'`)
        }
        items.value = items.value.filter((i) => i[comparisonProperty] !== item[comparisonProperty])
    }

    /**
     * Replaces the current collection with a new set of items.
     * @param newItems The new collection items.
     * @returns void
     */
    function setItems(newItems: CollectionItem[]) {
        if (Array.isArray(newItems)) {
            items.value = newItems
        }
    }

    /**
     * Updates an existing item in the collection.
     * @param updatedItem The updated collection item.
     * @param oldItem The existing collection item to update (optional).
     * @returns void
     */
    function updateItem(updatedItem: CollectionItem, oldItem?: CollectionItem) {
        if (!oldItem) {
            oldItem = getItem(getItemCriteria(updatedItem))
        }

        if (oldItem) {
            Object.assign(oldItem, updatedItem)
        }
    }

    return {
        addItem,
        clear,
        getItem,
        getItems,
        items,
        removeItem,
        setItems,
        updateItem
    }
}, { overrideReset: true })()