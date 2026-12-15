import { ref } from 'vue'
import { defineAStore } from 'pinia-plugin-subscription'
import { useItemStore } from './item'
import ParentStore from "../../plugins/parentStore"

export const useRollbackSnapshotStore = (rollback = false) => defineAStore(
    'rollbackSnapshotStore' + (rollback ? 'WithRollback' : ''),
    () => {
        const count = ref(0)
        const anotherRef = ref('initial value')

        function codeError() {
            increment(100)
            console.log('useRollbackSnapshotStore.codeError - before error - count:', count.value)
            return error
        }

        function increment(i = 1) {
            count.value += i
        }

        function throwError() {
            increment(24)
            console.log('useRollbackSnapshotStore.throwError - before error - count:', count.value)
            throw new Error('This is a test error')
        }

        return {
            codeError,
            count,
            anotherRef,
            increment,
            throwError
        }
    }, {
    parentsStores: [new ParentStore('rollbackItem', useItemStore)],
    rollbackAfterFailure: rollback ? {
        codeError: ['count'],
        throwError: ['count']
    } : true
})()