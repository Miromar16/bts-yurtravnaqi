<script setup lang="ts">
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'
const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
</script>
<template><footer class="footer"><div class="container footer-grid">
 <div><RouterLink class="footer-brand" to="/"><img src="/bst-logo.jpg" alt="BST"/>BST YURT RAVNAQI</RouterLink><p>{{t('Открывайте образовательные возможности и выбирайте свой путь осознанно.','Ta’lim imkoniyatlarini kashf eting va öz yölingizni ongli tanlang.','Explore education opportunities and choose your next step with confidence.')}}</p></div>
 <div><h4>{{t('Навигация','Navigatsiya','Navigation')}}</h4><RouterLink :to="{path:'/',hash:'#directions'}">{{t('Направления','Yönalişlar','Programs')}}</RouterLink><RouterLink :to="{path:'/',hash:'#graduates'}">{{t('Выпускники','Bitiruvchilar','Graduates')}}</RouterLink><RouterLink to="/opportunities">{{t('Возможности','Imkoniyatlar','Opportunities')}}</RouterLink><RouterLink to="/test">{{t('Пройти тест','Testdan ötiş','Take the test')}}</RouterLink><RouterLink to="/dashboard">{{t('Личный кабинет','Şaxsiy kabinet','Dashboard')}}</RouterLink></div>
 <div><h4>{{t('Важно знать','Muhim ma’lumot','Good to know')}}</h4><p>{{t('Рекомендации информационные и не гарантируют поступление. Сведения о программах и условия поступления уточняйте у техникума.','Tavsiyalar ma’lumot uçun; qabul kafolatlanmaydi. Dasturlar va qabul şartlarini texnikumdan aniqlang.','Recommendations do not guarantee admission. Program and admission details should be confirmed with the college.')}}</p></div>
 </div><div class="container footer-bottom"><span>© {{new Date().getFullYear()}} BST YURT RAVNAQI</span><span>{{t('BST YURT RAVNAQI · Buxoro Soliq Texnikumi','BST YURT RAVNAQI · Buxoro Soliq Texnikumi','BST YURT RAVNAQI · Buxoro Soliq Texnikumi')}}</span></div></footer></template>
