<script setup lang="ts">
import { ref } from 'vue';
import { useContactStore } from '../../../stores/contact';


const contactStore = useContactStore('newContactStore')
const currentAction = ref('setData')

contactStore.setData({
    id: 2,
    firstname: 'Mathiew',
    email: 'mz@mail.com',
    errors: [],
    instagram: 'm@th13wZ_insta',
    lastname: 'Zeur',
    mobilePhone: '0605040302',
    twitter: '@m4th13wZ_twitter'
})

setTimeout(() => {
    contactStore.email = 'mathiewzeur@mail.com'
    contactStore.instagram = 'm@th13wZ'
    contactStore.twitter = '@m4th13wZ'
}, 2500)

setTimeout(() => {
    contactStore.addError({ id: 'contact-error', message: 'Contact error' })
    currentAction.value = 'addError'
}, 5000)
</script>

<template>
    <div class="contact-ctn">
        <h2>Contact Store</h2>
        <p>Current Action: {{ currentAction }}</p>
        <div>
            <div>
                <p>contactStore.contact:</p>
                <pre>{{ contactStore.contact }}</pre>
            </div>
            <div v-if="contactStore.hasError()">
                <p>Contact has error:</p>
                <pre>{{ contactStore.getError({ id: 'contact-error' }) }}</pre>
            </div>
        </div>
    </div>
</template>

<style scoped>
.contact-ctn>div {
    display: flex;
    justify-content: space-between;

    pre {
        background-color: #000000;
        padding: 10px;
    }
}

.contact-ctn>div,
p {
    text-align: left;
}
</style>