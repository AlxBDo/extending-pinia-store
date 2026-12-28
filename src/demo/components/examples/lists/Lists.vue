<script lang="ts" setup>
import { ref } from 'vue'
import { useListsStore } from '../../../stores/lists.ts'
import AddList from './demo/AddList.vue'
import DisplayResult from '../displayResult/DisplayResult.vue'
import GetById from './demo/GetById.vue'
import GetItems from './demo/GetItems.vue'
import RemoveList from './demo/RemoveList.vue'


const listTypeLabels = ['wish', 'shopping', 'task']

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