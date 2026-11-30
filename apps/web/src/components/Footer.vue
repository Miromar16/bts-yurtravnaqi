<script setup lang="ts">
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'
import {Phone, Send, Instagram} from 'lucide-vue-next'
// Enable Instagram only with a confirmed official profile URL.
const instagramUrl = (() => {
  try {
    const url = new URL(import.meta.env.VITE_INSTAGRAM_URL || '')
    return url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname) && url.pathname !== '/' ? url.href : ''
  } catch { return '' }
})()
const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
</script>
<template><footer class="footer"><div class="container footer-grid">
 <div><RouterLink class="footer-brand" to="/"><img src="/bst-logo.jpg" alt="BST"/>BST YURT RAVNAQI</RouterLink><p>{{t('Открывайте образовательные возможности и выбирайте свой путь осознанно.','Ta’lim imkoniyatlarini kashf eting va öz yölingizni ongli tanlang.','Explore education opportunities and choose your next step with confidence.')}}</p></div>
 <div><h4>{{t('Навигация','Navigatsiya','Navigation')}}</h4><RouterLink :to="{path:'/',hash:'#directions'}">{{t('Направления','Yönalişlar','Programs')}}</RouterLink><RouterLink :to="{path:'/',hash:'#graduates'}">{{t('Выпускники','Bitiruvchilar','Graduates')}}</RouterLink><RouterLink to="/opportunities">{{t('Возможности','Imkoniyatlar','Opportunities')}}</RouterLink><RouterLink to="/test">{{t('Пройти тест','Testdan ötiş','Take the test')}}</RouterLink><RouterLink to="/dashboard">{{t('Личный кабинет','Şaxsiy kabinet','Dashboard')}}</RouterLink></div>
 <div class="bst-footer-contact">
   <h4>{{t('Для информации','Ma’lumot uchun','Contact information')}}</h4>
   <a class="bst-contact-phone" href="tel:+998652202255"><Phone :size="18" aria-hidden="true"/> +998 65 220 22 55</a>
   <div class="bst-contact-socials">
     <a href="https://t.me/bux_soliqtexnikum" target="_blank" rel="noopener noreferrer"><Send :size="16" aria-hidden="true"/> Telegram</a>
     <a v-if="instagramUrl" :href="instagramUrl" target="_blank" rel="noopener noreferrer"><Instagram :size="16" aria-hidden="true"/> Instagram</a>
     <span v-else class="bst-contact-pending" aria-disabled="true" :title="t('Ссылка появится после подтверждения','Havola tasdiqlangach qo‘shiladi','Link pending confirmation')"><Instagram :size="16" aria-hidden="true"/> Instagram</span>
   </div>
 </div>
 </div><div class="container footer-bottom"><span>© {{new Date().getFullYear()}} BST YURT RAVNAQI</span><span>{{t('BST YURT RAVNAQI · Buxoro Soliq Texnikumi','BST YURT RAVNAQI · Buxoro Soliq Texnikumi','BST YURT RAVNAQI · Buxoro Soliq Texnikumi')}}</span></div></footer></template>

<style scoped>
.footer-grid .bst-footer-contact .bst-contact-phone { display: inline-flex; align-items:center; gap: 9px; font-size: 17px; font-weight: 650; color: #f3dc91; margin: 0 0 14px; white-space: nowrap; }
.bst-contact-socials { display: flex; flex-wrap: wrap; gap: 9px; }
.footer-grid .bst-contact-socials a, .bst-contact-pending { display: inline-flex; align-items:center; gap: 7px; border: 1px solid #ffffff45; color: #f5f4ff; padding: 10px 12px; font-size: 13px; line-height: 1; margin: 0; text-decoration: none; }
.footer-grid .bst-contact-socials a:hover { color: #131443; background: #e0bb53; border-color: #e0bb53; }
.bst-contact-pending { opacity: .5; cursor: default; }
.footer-grid .bst-footer-contact a:focus-visible { outline: 2px solid #e0bb53; outline-offset: 3px; }
</style>
