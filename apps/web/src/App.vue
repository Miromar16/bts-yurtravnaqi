<script setup lang="ts">
import {onMounted} from 'vue'
import {useRouter} from 'vue-router'
import {useApp} from './stores/app'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
import DigitalPortalIntro from './components/DigitalPortalIntro.vue'
const store=useApp()
const router=useRouter()
onMounted(async()=>{
 const url=new URL(window.location.href)
 const lang=url.searchParams.get('lang')
 if(lang==='uz'||lang==='ru'||lang==='en')store.setLang(lang)
 // A legacy Telegram link must not sign the student in automatically.
 const legacyTicket=url.searchParams.has('bst_login')
 if(legacyTicket){
  await router.replace({path:'/login',query:{redirect:'/test'}})
 }else if(url.searchParams.has('lang')){
  url.searchParams.delete('lang')
  window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
 }
 // The secure HttpOnly cookie determines if this visit originated in Telegram.
 // A direct website visitor is never counted as a bot visitor.
 void fetch('/api/telegram/site-visit',{method:'POST',credentials:'include'}).catch(()=>{})
 await store.checkAuth()
})
</script>
<template><div class="app-shell"><Header/><main><RouterView/></main><Footer/><DigitalPortalIntro/></div></template>
