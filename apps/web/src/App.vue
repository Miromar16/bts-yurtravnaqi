<script setup lang="ts">
import {onMounted} from 'vue'
import {useApp} from './stores/app'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
import DigitalPortalIntro from './components/DigitalPortalIntro.vue'
const store=useApp()
onMounted(()=>{store.checkAuth()})
</script>
<template><div class="app-shell"><Header/><main><RouterView/></main><Footer/><DigitalPortalIntro/></div></template>
