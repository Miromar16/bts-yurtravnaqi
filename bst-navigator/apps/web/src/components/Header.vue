<script setup lang="ts">
import {ref} from 'vue'
import {useApp} from '../stores/app'
import {Menu,X,ArrowUpRight,ChevronDown} from 'lucide-vue-next'
const store=useApp();const open=ref(false)
</script>
<template>
<header class="site-header"><div class="container header-inner">
 <RouterLink to="/" class="brand" @click="open=false"><span class="brand-mark"><img src="/bst-logo.jpg" alt="Buxoro Soliq Texnikumi"/></span><span><strong>BST <em>Navigator</em></strong><small>BUXORO SOLIQ TEXNIKUMI</small></span></RouterLink>
 <nav class="nav-desktop"><RouterLink to="/">{{store.label('Главная','Bosh sahifa')}}</RouterLink><RouterLink to="/catalog">{{store.label('Направления','Yo‘nalishlar')}}</RouterLink><RouterLink to="/dashboard">{{store.label('Мой кабинет','Shaxsiy kabinet')}}</RouterLink><RouterLink v-if="store.user?.role==='admin'||store.user?.role==='consultant'" to="/admin">Admin</RouterLink></nav>
 <div class="header-actions"><div class="lang-switch" aria-label="Language"><button :class="{active:store.lang==='uz'}" @click="store.setLang('uz')">UZ</button><button :class="{active:store.lang==='ru'}" @click="store.setLang('ru')">RU</button></div><RouterLink :to="store.user?'/dashboard':'/login'" class="header-login">{{store.user?store.label('Кабинет','Kabinet'):store.label('Войти','Kirish')}}</RouterLink><RouterLink to="/test" class="btn btn-primary header-cta">{{store.label('Начать тест','Testni boshlash')}} <ArrowUpRight :size="16"/></RouterLink></div>
 <button class="menu-toggle" :aria-label="open?'Close menu':'Open menu'" @click="open=!open"><X v-if="open"/><Menu v-else/></button>
</div><div v-if="open" class="mobile-menu"><RouterLink to="/" @click="open=false">{{store.label('Главная','Bosh sahifa')}}</RouterLink><RouterLink to="/catalog" @click="open=false">{{store.label('Направления','Yo‘nalishlar')}}</RouterLink><RouterLink to="/dashboard" @click="open=false">{{store.label('Мой кабинет','Shaxsiy kabinet')}}</RouterLink><RouterLink to="/test" @click="open=false">{{store.label('Начать тест','Testni boshlash')}}</RouterLink><RouterLink to="/login" @click="open=false">{{store.label('Войти','Kirish')}}</RouterLink><div class="lang-switch"><button :class="{active:store.lang==='uz'}" @click="store.setLang('uz')">UZ</button><button :class="{active:store.lang==='ru'}" @click="store.setLang('ru')">RU</button></div></div></header>
</template>
