import ParentStore from "../../plugins/parentStore";
import { defineAStore } from "pinia-plugin-subscription";
import { useItemStore, type IItemStore, type IItemStoreState } from "./item";


export interface OptionApiState extends IItemStoreState {
    test?: string
}

export interface OptionApiStore extends IItemStore {
    logTest: () => void
    setTest: (testData: OptionApiState) => void
}


export const useOptionApiStore = defineAStore<OptionApiStore, OptionApiState>(
    'optionApiStore',
    {
        state: () => ({
            test: undefined
        }),
        actions: {
            setTest(testData: OptionApiState) {
                if (testData.test) { this.test = testData.test }

                this.setData && this.setData(testData)
            }
        }
    },
    { parentsStores: [new ParentStore('optionApi', useItemStore)] }
)