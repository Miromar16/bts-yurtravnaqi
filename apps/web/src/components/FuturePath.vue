<script setup lang="ts">
import {computed,ref} from 'vue'
import {useApp} from '../stores/app'
import {programName} from '../lib/i18n'
import {modernUz} from '../lib/uz'
import {GraduationCap,BookOpen,BriefcaseBusiness,Route,ArrowRight,Compass} from 'lucide-vue-next'
const props=defineProps<{programs:any[];grade:number}>()
const store=useApp(),selected=ref(0)
const program=computed(()=>props.programs[selected.value]?.program)
const isUniversity=computed(()=>program.value?.institution?.type==='UNIVERSITY')
const items=computed(()=>props.grade<9?[
 {icon:GraduationCap,ru:`${props.grade}-й класс`,uz:`${props.grade}-sinf`,en:`Grade ${props.grade}`},
 {icon:Compass,ru:'Изучение интересов',uz:'Qiziqişlarni örganiş',en:'Explore interests'},
 {icon:BookOpen,ru:'Завершить 9-й или 11-й класс',uz:'9- yoki 11-sinfni bitiriş',en:'Finish grade 9 or 11'},
 {icon:BriefcaseBusiness,ru:'Изучить варианты поступления',uz:'Qabul yönalişlarini örganiş',en:'Explore admission options'}
]:[
 {icon:GraduationCap,ru:`${props.grade}-й класс`,uz:`${props.grade}-sinf`,en:`Grade ${props.grade}`},
 {icon:BookOpen,ru:isUniversity.value?'Университет':'Техникум / колледж',uz:isUniversity.value?'Universitet':'Texnikum / kollej',en:isUniversity.value?'University':'Technical college'},
 {icon:BriefcaseBusiness,ru:'Практика / стажировка',uz:'Amaliyot',en:'Practice / internship'},
 {icon:Compass,ru:'Первые карьерные шаги',uz:'Kasbga ilk qadam',en:'First career steps'}
])
</script>
<template><div v-if="programs?.length" class="future-path"><div class="future-head"><div><div class="eyebrow"><span class="gold-dot"></span>{{store.lang==='ru'?'МАРШРУТ ОБРАЗОВАНИЯ':store.lang==='en'?'FUTURE PATH SIMULATOR':'TA’LIM YÖLI'}}</div><h2>{{store.label('Представьте свой', 'Kelajak')}} <span class="gold-highlight">{{store.label('следующий шаг','yo‘lingizni tasavvur qiling')}}</span></h2><p>{{store.label('Иллюстрация возможного пути, а не гарантированная последовательность обучения или работы.','Bu mumkin bo‘lgan yo‘lning namunasi, kafolatlangan ish yoki o‘qish rejasi emas.')}}</p></div><Route :size="31"/></div><div class="future-picker"><button v-for="(r,i) in programs" :key="r.id" :class="{active:selected===i}" @click="selected=i">{{programName(r.program,store.lang)}}</button></div><div class="future-steps"><div v-for="(x,i) in items" :key="i" class="future-step"><div class="future-icon"><component :is="x.icon" :size="21"/></div><span>{{store.lang==='ru'?x.ru:store.lang==='en'?x.en:modernUz(x.uz)}}</span><ArrowRight v-if="i<items.length-1" :size="17" class="future-arrow"/></div></div><p class="future-warning">{{props.grade<9?(store.lang==='en'?'This path is an early exploration guide; admission becomes possible only after completing the required school grade.':store.lang==='ru'?'Это пример маршрута на будущее. Поступить можно только после окончания класса, предусмотренного правилами приёма.':'Bu kelajak yönalişi; qabul uçun belgilangan sinfni tamomlaş kerak.'):store.label('Маршрут не учитывает неподтверждённые сроки приёма, условия или обещания трудоустройства.','Yo‘l tasdiqlanmagan qabul muddati yoki ish kafolatlarini nazarda tutmaydi.')}}</p></div></template>
