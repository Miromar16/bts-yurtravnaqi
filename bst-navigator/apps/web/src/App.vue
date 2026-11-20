<script setup lang="ts">
import {onMounted} from 'vue'
import {useApp} from './stores/app'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
const store=useApp()
onMounted(()=>{document.documentElement.lang=store.lang;store.checkAuth()})
</script>
<template><div class="app-shell"><Header/><main><RouterView/></main><Footer/></div></template>
