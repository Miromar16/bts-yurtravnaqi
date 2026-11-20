<script setup lang="ts">
import {computed,ref} from 'vue'
import {useApp} from '../stores/app'
import {GraduationCap,BookOpen,BriefcaseBusiness,Route,ArrowRight,Compass} from 'lucide-vue-next'
const props=defineProps<{programs:any[];grade:number}>()
const store=useApp(),selected=ref(0)
const program=computed(()=>props.programs[selected.value]?.program)
const isUniversity=computed(()=>program.value?.institution?.type==='UNIVERSITY')
const items=computed(()=>[
 {icon:GraduationCap,ru:`${props.grade}-й класс`,uz:`${props.grade}-sinf`},
 {icon:BookOpen,ru:isUniversity.value?'Университет':'Техникум / колледж',uz:isUniversity.value?'Universitet':'Texnikum / kollej'},
 {icon:BriefcaseBusiness,ru:'Практика / стажировка',uz:'Amaliyot'},
 {icon:Compass,ru:'Первые карьерные шаги',uz:'Kasbga ilk qadam'}
])
</script>
<template><div v-if="programs?.length" class="future-path"><div class="future-head"><div><div class="eyebrow"><span class="gold-dot"></span>FUTURE PATH SIMULATOR</div><h2>{{store.label('Представь свой', 'Kelajak')}} <span class="gold-highlight">{{store.label('следующий шаг','yo‘lingni tasavvur qil')}}</span></h2><p>{{store.label('Иллюстрация возможного пути, а не гарантированная последовательность обучения или работы.','Bu mumkin bo‘lgan yo‘lning namunasi, kafolatlangan ish yoki o‘qish rejasi emas.')}}</p></div><Route :size="31"/></div><div class="future-picker"><button v-for="(r,i) in programs" :key="r.id" :class="{active:selected===i}" @click="selected=i">{{store.lang==='ru'?r.program.nameRu:r.program.nameUz}}</button></div><div class="future-steps"><div v-for="(x,i) in items" :key="i" class="future-step"><div class="future-icon"><component :is="x.icon" :size="21"/></div><span>{{store.lang==='ru'?x.ru:x.uz}}</span><ArrowRight v-if="i<items.length-1" :size="17" class="future-arrow"/></div></div><p class="future-warning">{{store.label('Маршрут не учитывает неподтверждённые сроки приёма, условия или обещания трудоустройства.','Yo‘l tasdiqlanmagan qabul muddati yoki ish kafolatlarini nazarda tutmaydi.')}}</p></div></template>
