<script setup lang="ts">
import {ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {useApp} from '../stores/app'
import {Menu,X,ArrowUpRight} from 'lucide-vue-next'
import {modernUz} from '../lib/uz'
const store=useApp(),route=useRoute(),open=ref(false)
const adminUrl=import.meta.env.VITE_ADMIN_URL||''
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const sections=[
 {to:{path:'/',hash:''},ru:'Главная',uz:'Boş sahifa',en:'Home'},
 {to:{path:'/',hash:'#directions'},ru:'Направления',uz:'Yönalişlar',en:'Programs'},
 {to:{path:'/',hash:'#graduates'},ru:'Выпускники',uz:'Bitiruvçilar.',en:'Graduates'},
 {to:{path:'/opportunities',hash:''},ru:'Возможности',uz:'Imkoniyatlar',en:'Opportunities'},
 {to:{path:'/history',hash:''},ru:'История',uz:'Tarix',en:'History'}
]
const current=(entry:any)=>entry.to.path===route.path&&entry.to.hash===(route.hash||'')
watch(()=>route.fullPath,()=>{open.value=false})
</script>
<template>
<header class="site-header"><div class="container header-inner">
  <RouterLink to="/" class="brand" @click="open=false"><span class="brand-mark"><img src="/bst-logo.jpg" alt="Buxoro Soliq Texnikumi"/></span><span><strong>BST <em>YURT RAVNAQI</em></strong><small>BUXORO SOLIQ TEXNIKUMI</small></span></RouterLink>
  <nav class="nav-desktop" :aria-label="t('Основная навигация','Asosiy navigatsiya','Main navigation')"><RouterLink v-for="item in sections" :key="item.ru" :to="item.to" :class="{'bst-nav-active':current(item)}">{{t(item.ru,item.uz,item.en)}}</RouterLink></nav>
  <div class="header-actions">
    <div class="lang-switch" role="group" aria-label="Interface language"><button type="button" :class="{active:store.lang==='uz'}" :aria-pressed="store.lang==='uz'" @click="store.setLang('uz')">UZ</button><button type="button" :class="{active:store.lang==='en'}" :aria-pressed="store.lang==='en'" @click="store.setLang('en')">EN</button><button type="button" :class="{active:store.lang==='ru'}" :aria-pressed="store.lang==='ru'" @click="store.setLang('ru')">RU</button></div>
    <RouterLink :to="store.user?'/dashboard':'/login'" class="header-login">{{store.user?t('Кабинет','Kabinet','Account'):t('Войти','Kiriş','Sign in')}}</RouterLink>
    <RouterLink to="/test" class="btn btn-primary header-cta">{{t('Пройти тест','Testni boşlang','Take the test')}} <ArrowUpRight :size="16"/></RouterLink>
  </div>
  <button type="button" class="menu-toggle" :aria-expanded="open" :aria-label="open?t('Закрыть меню','Menyuni yopiş','Close menu'):t('Открыть меню','Menyuni oçiş','Open menu')" @click="open=!open"><X v-if="open"/><Menu v-else/></button>
</div>
<div v-if="open" class="mobile-menu">
  <RouterLink v-for="item in sections" :key="item.ru" :to="item.to" @click="open=false">{{t(item.ru,item.uz,item.en)}}</RouterLink>
  <RouterLink to="/test" @click="open=false">{{t('Пройти тест','Testni boşlang','Take the test')}}</RouterLink>
  <RouterLink :to="store.user?'/dashboard':'/login'" @click="open=false">{{store.user?t('Личный кабинет','Şaxsiy kabinet','Dashboard'):t('Войти','Kiriş','Sign in')}}</RouterLink>
  <a v-if="(store.user?.role==='admin'||store.user?.role==='consultant') && adminUrl" :href="adminUrl" target="_blank" rel="noopener noreferrer" @click="open=false">{{t('Управление','Boşqaruv','Administration')}}</a>
  <div class="lang-switch" role="group" aria-label="Interface language"><button type="button" :class="{active:store.lang==='uz'}" @click="store.setLang('uz')">Özbekça</button><button type="button" :class="{active:store.lang==='en'}" @click="store.setLang('en')">English</button><button type="button" :class="{active:store.lang==='ru'}" @click="store.setLang('ru')">Русский</button></div>
</div></header>
</template>
