import { defineAStore } from "pinia-plugin-subscription";
import ParentStore from "../../plugins/parentStore";
import { useUserStore, type UserStore, type UserState } from "./user";


function actionAfter(result: any) {
    console.log('actionAfter', result)
}

function actionBefore(user: Partial<UserState>) {
    console.log('actionBefore', user)
    return { ...user, lastname: `${user.lastname} - modif` }
}

export const useConnectedUserStore = defineAStore<UserStore, UserState>(
    'connectedUser',
    () => ({}),
    {
        flows: { setData: { before: actionBefore }, addError: { after: actionAfter } },
        parentsStores: [new ParentStore('userConnected', useUserStore)],
        persist: {
            excludedKeys: ['@id', 'errors'],
            persistedPropertiesToEncrypt: ['email', 'password', 'username'],
            watchMutation: true
        }
    }
)