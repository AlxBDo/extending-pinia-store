<script lang="ts" setup>
import type { List } from '../../../models/list'

import { ref, computed } from 'vue'
import { useListsStore } from '../../../stores/lists.ts'

import AddList from './demo/AddList.vue'
import DisplayResult from '../displayResult/DisplayResult.vue'
import GetById from './demo/GetById.vue'
import GetItems from './demo/GetItems.vue'
import RemoveList from './demo/RemoveList.vue'
import SectionSelector from '../SectionSelector.vue'
import StoreCreation from './explanation/StoreCreation.vue'
import SyntaxStoreSelector from '../SyntaxStoreSelector.vue'
import UseStore from './explanation/UseStore.vue'


const activeSection = ref<'explanation' | 'forms'>('explanation')
const isOptionApi = ref(false)
const listTypeLabels = ['wish', 'shopping', 'task']

function isOptionApiToggle() {
    isOptionApi.value = !isOptionApi.value
}

function setActiveSection(section: 'explanation' | 'forms') {
    activeSection.value = section
}

function resetStore() {
    listsStore.$reset()
}


const listsStore = useListsStore()

if (!listsStore.lists.length) {
    listsStore.setLists([
        { id: 1, name: 'My first list', type: '0' },
        { id: 2, name: 'My second list', type: '1' },
        { id: 3, name: 'My third list', type: '2' }
    ])
}

if (!listsStore.users.length) {
    listsStore.setUsers([
        { id: 1, username: 'user1@mail.com' },
        { id: 2, username: 'user2@mail.com' }
    ])
}

setTimeout(() => {
    listsStore.addUser({ id: 3, username: 'user3@mail.com' })
    console.log('Lists.vue - listStore.user', listsStore.users, listsStore.getUsers(), listsStore)
}, 1000)
</script>

<template>
    <div>
        <h2>Lists store</h2>
        <div id="forms">
            <div>
                <h3>Lists contains in store</h3>
                <DisplayResult :result="listsStore.lists" />
                <br />
                <button @click="resetStore">Reset Store</button>
            </div>
            <div>
                <AddList :list-type-labels :lists-store />
                <RemoveList :lists="listsStore.lists" :remove-item="listsStore.removeItem" />
                <GetById :get-item="listsStore.getItem" />
                <GetItems :lists-store />
            </div>
        </div>
    </div>
</template>

<style scoped>
#forms {
    display: flex;
    justify-content: space-between;
    margin: auto;
    flex-wrap: wrap;
    text-align: left;

    div:first-of-type {
        font-size: small;
        width: 20%;
        background-color: #4a4a4a;
        padding: 1em;
    }
}

#forms :deep(form) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    max-width: 550px;
    min-width: 320px;
    width: 100%;
    margin: 2% auto;

    h3 {
        width: 100%;
        margin: 0;
    }

    label {
        margin-right: 5px;
    }
}
</style>