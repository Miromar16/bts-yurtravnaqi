<script setup lang="ts">
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
import DigitalPortalIntro from './components/DigitalPortalIntro.vue'
</script>
<template><div class="app-shell"><Header/><main><RouterView :key="$route.path"/></main><Footer/><DigitalPortalIntro/></div></template>
