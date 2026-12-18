<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {ArrowUpRight,ArrowDown,ArrowLeft,ArrowRight,Pause,Play} from 'lucide-vue-next'
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

const props=withDefaults(defineProps<{mode?:'home'|'opportunities'}>(),{mode:'home'})
const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const localized=(copy:Copy)=>store.lang==='uz'?modernUz(copy.uz):copy[store.lang]
type Copy={ru:string;uz:string;en:string}
type Slide={image:string;label:Copy;title:Copy;accent?:Copy;summary:Copy;position?:string}
const homeSlides:Slide[]=[
  {image:'/campus/campus-entrance.webp',position:'center 52%',
   label:{ru:'BUXORO SOLIQ TEXNIKUMI / ЗНАКОМСТВО',uz:'BUXORO SOLIQ TEXNIKUMI / TANIŞUV',en:'BUXORO SOLIQ TEXNIKUMI / INTRODUCTION'},
   title:{ru:'Образование',uz:'Kelajak uchun',en:'Education for'},
   accent:{ru:'ДЛЯ БУДУЩЕГО!',uz:'TA’LIM!',en:'THE FUTURE!'},
   summary:{ru:'Современные профессии — уверенное будущее!',uz:'Zamonaviy kasblar — mustahkam kelajak!',en:'Modern careers for a brighter future!'}},
  {image:'/campus/campus-community.webp',position:'center 53%',
   label:{ru:'НАШЕ СООБЩЕСТВО',uz:'BIZNING JAMOA',en:'OUR COMMUNITY'},
   title:{ru:'Одна команда —',uz:'Bir jamoa —',en:'One team,'},
   accent:{ru:'ОДНА ЦЕЛЬ!',uz:'BIR MAQSAD!',en:'ONE GOAL!'},
   summary:{ru:'Знакомьтесь с людьми, участвуйте в общих проектах и развивайте свои навыки.',uz:'Yangi insonlar bilan tanişing, loyihalarda qatnaşing va öz mahoratingizni rivojlantiring.',en:'Meet people, collaborate on projects and develop skills for the next stage.'}},
  {image:'/campus/campus-classroom.webp',position:'center 45%',
   label:{ru:'УЧЁБА И ПРАКТИКА',uz:'TA’LIM VA AMALIYOT',en:'LEARNING & PRACTICE'},
   title:{ru:'От теории',uz:'Nazariyadan',en:'From theory'},
   accent:{ru:'К ПРАКТИКЕ!',uz:'AMALIYOTGA!',en:'TO PRACTICE!'},
   summary:{ru:'Учебные занятия, новые идеи и практический подход к выбранному направлению.',uz:'Darslar, yangi ğoyalar va tanlangan sohaga amaliy yondaşuv.',en:'Classroom learning, fresh ideas and a practical approach to your interests.'}},
  {image:'/campus/campus-study.webp',position:'center 48%',
   label:{ru:'СРЕДА ДЛЯ РОСТА',uz:'RIVOJLANIŞ MUHITI',en:'ROOM TO GROW'},
   title:{ru:'Найдите',uz:'Kelajak kasbini',en:'Find'},
   accent:{ru:'СВОЁ ДЕЛО!',uz:'TANLANG!',en:'YOUR PATH!'},
   summary:{ru:'Исследуйте свои интересы, пробуйте новые задачи и выбирайте подходящие возможности.',uz:'Qiziqishlaringizni o‘rganing, yangi vazifalarni sinab ko‘ring va imkoniyatlarni tanlang.',en:'Explore your interests, try new challenges and choose a path that fits you.'}}
]
const opportunitySlides:Slide[]=[
  {image:'/campus/campus-entrance.webp',position:'center 48%',
   label:{ru:'ПОСЛЕ ТЕХНИКУМА / ВЫСШЕЕ ОБРАЗОВАНИЕ',uz:'TEXNIKUMDAN KEYIN / OLIY TA’LIM',en:'AFTER COLLEGE / HIGHER EDUCATION'},
   title:{ru:'ОТ ТЕХНИКУМА — К УНИВЕРСИТЕТУ.',uz:'TEXNIKUMDAN — UNIVERSITET SARI.',en:'YOUR NEXT STEP: UNIVERSITY.'},
   summary:{ru:'Узнайте, какие университеты Узбекистана стоит рассмотреть после BST, и как подготовиться к поступлению.',uz:'BSTdan keyin qaysi universitetlarda o‘qishni davom ettirish mumkinligini va qabulga qanday tayyorlanishni o‘rganing.',en:'Explore universities in Uzbekistan and plan the next step after your time at BST.'}},
  {image:'/campus/campus-study-wide.webp',position:'center 48%',
   label:{ru:'ЭКОНОМИКА / БАНКИ / УЧЁТ',uz:'IQTISODIYOT / BANK / HISOB',en:'ECONOMICS / BANKING / ACCOUNTING'},
   title:{ru:'ЗНАНИЯ ОТКРЫВАЮТ НОВЫЕ ДВЕРИ.',uz:'BILIM YANGI EŞIKLARNI OÇADI.',en:'KNOWLEDGE OPENS DOORS.'},
   summary:{ru:'Экономика, финансы и аналитика — возможные направления для продолжения обучения.',uz:'Iqtisodiyot, moliya va tahlil — keyingi ta’lim uçun mumkin bölgan yönalişlar.',en:'Economics, finance and analytics are among the fields you can explore next.'}},
  {image:'/campus/campus-classroom.webp',position:'center 48%',
   label:{ru:'ТЕХНОЛОГИИ / ПРОЕКТЫ / РОСТ',uz:'TEXNOLOGIYALAR / LOYIHALAR / ÖSIŞ',en:'TECHNOLOGY / PROJECTS / GROWTH'},
   title:{ru:'НАВЫКИ ПРЕВРАЩАЮТСЯ В ВОЗМОЖНОСТИ.',uz:'KÖNIKMALAR — YANGI IMKONIYATLAR.',en:'SKILLS BECOME OPPORTUNITIES.'},
   summary:{ru:'Изучайте цифровые инструменты и выбирайте направления, которые действительно интересны Вам.',uz:'Raqamli vositalarni o‘rganing va qiziqishlaringizga mos yo‘nalishlarni tanlang.',en:'Build digital skills and discover programs that match your interests.'}},
  {image:'/campus/campus-community.webp',position:'center 52%',
   label:{ru:'ВАША ОБРАЗОВАТЕЛЬНАЯ ТРАЕКТОРИЯ',uz:'SIZNING TA’LIM YÖLINGIZ',en:'YOUR EDUCATION PATH'},
   title:{ru:'ВЫБИРАЙТЕ ПУТЬ ОСОЗНАННО.',uz:'O‘Z YO‘LINGIZNI ONGLI TANLANG.',en:'CHOOSE YOUR PATH WITH CONFIDENCE.'},
   summary:{ru:'Сравните университеты и проверьте требования приёма на официальных сайтах.',uz:'Universitetlarni solishtiring va qabul shartlarini rasmiy saytlarda tekshiring.',en:'Compare universities and check current admissions rules on their official websites.'}}
]
const slides=computed(()=>props.mode==='opportunities'?opportunitySlides:homeSlides)
const active=ref(0),paused=ref(false)
const current=computed(()=>slides.value[active.value])
let timer:ReturnType<typeof setInterval>|undefined
const number=(index:number)=>String(index+1).padStart(2,'0')
function next(){active.value=(active.value+1)%slides.value.length}
function previous(){active.value=(active.value-1+slides.value.length)%slides.value.length}
function jump(index:number){active.value=index;restart()}
function restart(){stop();if(!paused.value && typeof window!=='undefined'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(next,6600)}
function stop(){if(timer!==undefined){clearInterval(timer);timer=undefined}}
function togglePause(){paused.value=!paused.value;restart()}
let touchX:number|null=null
function touchStart(event:TouchEvent){touchX=event.changedTouches[0]?.clientX??null}
function touchEnd(event:TouchEvent){if(touchX===null)return;const diff=(event.changedTouches[0]?.clientX??touchX)-touchX;if(Math.abs(diff)>45){diff<0?next():previous();restart()}touchX=null}
onMounted(restart)
onUnmounted(stop)
</script>

<template>
 <section :id="props.mode==='opportunities'?'opportunities-top':'top'" class="campus-hero" :aria-label="props.mode==='opportunities'?t('Возможности после техникума','Texnikumdan keyingi imkoniyatlar','Opportunities after college'):t('Знакомство с техникумом','Texnikum bilan tanişuv','Discover the college')" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
  <div v-for="(slide,i) in slides" :key="slide.image" class="campus-hero-slide" :class="{'is-active':i===active}" :style="{'background-image':`url(${slide.image})`,'background-position':slide.position||'center'}" :aria-hidden="i!==active"></div>
  <div class="campus-hero-overlay"></div>
  <img src="/campus/bst-watermark.png" alt="" class="campus-hero-watermark" aria-hidden="true"/>
  <div class="container campus-hero-layout">
   <div class="campus-hero-content" :key="active">
    <h1 v-if="current.accent" class="campus-slogan">
      {{ current.title[store.lang] }} <span>{{ current.accent[store.lang] }}</span>
    </h1>
    <h1 v-else>{{localized(current.title)}}</h1>
    <p>{{localized(current.summary)}}</p>
    <div class="campus-hero-buttons">
      <RouterLink :to="props.mode==='opportunities'?{path:'/opportunities',hash:'#universities'}:'/opportunities'" class="campus-hero-primary">{{props.mode==='opportunities'?t('Смотреть университеты','Universitetlarni köriş','Explore universities'):t('О техникуме','Texnikum haqida','Explore our college')}} <ArrowUpRight :size="19"/></RouterLink>
      <RouterLink :to="props.mode==='opportunities'?{path:'/opportunities',hash:'#partners'}:{path:'/',hash:'#directions'}" class="campus-hero-secondary">{{props.mode==='opportunities'?t('Организации и партнёры','Hamkorlik va taşkilotlar','Organizations & partners'):t('Направления','Yönalişlar','Programs')}} <ArrowDown :size="17"/></RouterLink>
    </div>
   </div>
   <div class="campus-hero-number"><span>{{number(active)}}</span><div class="campus-hero-number-track"></div><span>{{number(slides.length)}}</span></div>
  </div>
  <div class="container campus-hero-bottom">
    <div class="campus-hero-thumbs" role="group" :aria-label="t('Слайды','Slaydlar','Slides')">
      <button v-for="(slide,index) in slides" :key="index" type="button" class="campus-hero-thumb" :class="{'is-active':active===index}" :aria-label="`${number(index)} — ${localized(slide.label)}`" :aria-pressed="active===index" @click="jump(index)">
        <img :src="slide.image" alt="" :loading="index===0?'eager':'lazy'"/><span><small>0{{index+1}} / BST</small><strong>{{localized(slide.label)}}</strong></span>
      </button>
    </div>
    <div class="campus-hero-controls">
      <button type="button" @click="previous();restart()" :aria-label="t('Предыдущий слайд','Oldingi slayd','Previous slide')"><ArrowLeft :size="19"/></button>
      <button type="button" @click="togglePause" :aria-label="paused?t('Продолжить','Davom ettiriş','Play'):t('Пауза','Pauza','Pause')"><Play v-if="paused" :size="17"/><Pause v-else :size="17"/></button>
      <button type="button" @click="next();restart()" :aria-label="t('Следующий слайд','Keyingi slayd','Next slide')"><ArrowRight :size="19"/></button>
    </div>
  </div>
 </section>
</template>

<style scoped>
.campus-hero h1.campus-slogan {
  line-height: 1.1;
  font-size: clamp(28px, min(8.8vw, 6vw + 14px), 84px);
}
.campus-slogan span {
  display: block;
  margin-top: .08em;
  color: #f3cc69;
  font-size: 1.12em;
}
</style>
