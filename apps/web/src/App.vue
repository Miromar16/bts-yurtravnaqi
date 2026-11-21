<script setup lang="ts">
import {onMounted,onUnmounted} from 'vue'
import {useApp} from './stores/app'
import {post} from './lib/api'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
import DigitalPortalIntro from './components/DigitalPortalIntro.vue'
const store=useApp()
function preventContextMenu(event:Event){event.preventDefault()}
function preventTextCopy(event:ClipboardEvent){
 const target=event.target
 if(target instanceof HTMLElement&&(target.closest('input,textarea')||target.isContentEditable))return
 event.preventDefault()
}
onMounted(()=>{
 document.addEventListener('contextmenu',preventContextMenu)
 document.addEventListener('copy',preventTextCopy)
 document.addEventListener('cut',preventTextCopy)
})
onUnmounted(()=>{
 document.removeEventListener('contextmenu',preventContextMenu)
 document.removeEventListener('copy',preventTextCopy)
 document.removeEventListener('cut',preventTextCopy)
})
onMounted(async()=>{
 // A verified Telegram contact opens the public homepage, not /test.
 // Remove the one-use token from URL immediately to prevent accidental reuse.
 if(window.location.pathname==='/'){
  const url=new URL(window.location.href),token=url.searchParams.get('bst_login')||new URLSearchParams(url.hash.slice(1)).get('bst_login')
  if(token){
   const lang=(url.searchParams.get('lang')||new URLSearchParams(url.hash.slice(1)).get('lang'))
   if(lang==='uz'||lang==='ru'||lang==='en')store.setLang(lang)
   url.searchParams.delete('bst_login');url.searchParams.delete('lang');if(new URLSearchParams(url.hash.slice(1)).has('bst_login'))url.hash=''
   window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
   try{await post('/telegram/consume',{token})}
   catch(e){console.warn('Telegram sign-in URL expired or already used',e)}
  }
 }
 await store.checkAuth()
})
</script>
<template><div class="app-shell"><Header/><main><RouterView/></main><Footer/><DigitalPortalIntro/></div></template>
<style>
.app-shell{-webkit-user-select:none;user-select:none}
.app-shell input,.app-shell textarea,.app-shell [contenteditable="true"],.app-shell [contenteditable=""]{-webkit-user-select:text;user-select:text}
</style>
