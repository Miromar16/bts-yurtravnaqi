<script setup lang="ts">
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'
const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
</script>
<template><footer class="footer"><div class="container footer-grid">
 <div><RouterLink class="footer-brand" to="/"><img src="/bst-logo.jpg" alt="BST"/>BST Navigator</RouterLink><p>{{t('Открывай возможности образования и выбирай свой путь осознанно.','Ta’lim imkoniyatlarini kashf et va öz yölingni ongli tanla.','Explore education opportunities and choose your next step with confidence.')}}</p></div>
 <div><h4>{{t('Навигация','Navigatsiya','Navigation')}}</h4><RouterLink :to="{path:'/',hash:'#directions'}">{{t('Направления','Yönalişlar','Programs')}}</RouterLink><RouterLink :to="{path:'/',hash:'#graduates'}">{{t('Выпускники','Bitiruvchilar','Graduates')}}</RouterLink><RouterLink to="/opportunities">{{t('Возможности','Imkoniyatlar','Opportunities')}}</RouterLink><RouterLink to="/test">{{t('Пройти тест','Testdan ötiş','Take the test')}}</RouterLink><RouterLink to="/dashboard">{{t('Личный кабинет','Şaxsiy kabinet','Dashboard')}}</RouterLink></div>
 <div><h4>{{t('Важно знать','Muhim ma’lumot','Good to know')}}</h4><p>{{t('Рекомендации информационные и не гарантируют поступление. Демо-программы и данные необходимо проверить у техникума.','Tavsiyalar ma’lumot uçun; qabul kafolatlanmaydi. Namuna dastur va ma’lumotlarni texnikumdan tekşiring.','Recommendations do not guarantee admission. Demo programs and information need confirmation by the college.')}}</p></div>
 </div><div class="container footer-bottom"><span>© {{new Date().getFullYear()}} BST Navigator</span><span>{{t('Создано для Buxoro Soliq Texnikumi · Демо','Buxoro Soliq Texnikumi uçun · Namuna','Made for Buxoro Soliq Texnikumi · Demo')}}</span></div></footer></template>
