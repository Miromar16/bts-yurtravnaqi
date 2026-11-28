<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import {ArrowUpRight} from 'lucide-vue-next'
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

/**
 * Entrance animation on each full page load of the homepage (not on SPA
 * navigation). This deliberately does not use sessionStorage: it previously
 * marked the intro as seen forever in the same tab, making it appear missing.
 * Add ?intro=1 to preview from any route, or ?intro=0 to skip the intro.
 * Keep the live page underneath so routes and app data remain intact.
 */
const store=useApp()
const tr=(ru:string,uz:string,en:string)=>
  store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)

function shouldStart(){
  if(typeof window==='undefined')return false
  const mode=new URLSearchParams(window.location.search).get('intro')
  if(mode==='0')return false
  // Respect accessibility settings, including on an explicit replay.
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false
  if(mode==='1')return true
  // Only run on initial homepage loads, not on deep links to a test/report.
  return window.location.pathname==='/' || window.location.pathname==='/index.html'
}

const shown=ref(shouldStart())
const phase=ref<'gather'|'enter'|'reveal'>('gather')
const photo=ref(0)
const skipButton=ref<HTMLButtonElement|null>(null)
const photos=[
  '/campus/campus-entrance.webp',
  '/campus/campus-community.webp',
  '/campus/campus-classroom.webp',
  '/campus/campus-study.webp'
]
const timers:Array<ReturnType<typeof setTimeout>>=[]
let appShell:HTMLElement|null=null
let wasInert=false
let previousOverflow=''
let locked=false

function schedule(callback:()=>void,delay:number){timers.push(setTimeout(callback,delay))}
function releaseScroll(){
  if(locked&&typeof document!=='undefined'){
    document.body.style.overflow=previousOverflow
    if(appShell){
      if(!wasInert)appShell.removeAttribute('inert')
      appShell=null
    }
    locked=false
  }
}
function finish(){
  if(!shown.value)return
  for(const timer of timers)clearTimeout(timer)
  timers.length=0
  shown.value=false
  releaseScroll()
  window.removeEventListener('keydown',onKeydown)
  document.removeEventListener('visibilitychange',onVisibility)
}
function skip(){
  if(!shown.value)return
  for(const timer of timers)clearTimeout(timer)
  timers.length=0
  phase.value='reveal'
  schedule(finish,260)
}
function onKeydown(event:KeyboardEvent){if(event.key==='Escape')skip()}
function onVisibility(){if(document.hidden)finish()}

onMounted(()=>{
  if(!shown.value)return
  previousOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  appShell=document.querySelector('.app-shell')
  wasInert=!!appShell?.hasAttribute('inert')
  appShell?.setAttribute('inert','')
  locked=true
  window.addEventListener('keydown',onKeydown)
  document.addEventListener('visibilitychange',onVisibility)
  skipButton.value?.focus({preventScroll:true})
  schedule(()=>{photo.value=1},760)
  schedule(()=>{photo.value=2},1440)
  schedule(()=>{photo.value=3},2100)
  schedule(()=>{phase.value='enter'},2580)
  schedule(()=>{phase.value='reveal'},3420)
  schedule(finish,4150)
})
onBeforeUnmount(()=>{
  for(const timer of timers)clearTimeout(timer)
  timers.length=0
  releaseScroll()
  if(typeof window!=='undefined')window.removeEventListener('keydown',onKeydown)
  if(typeof document!=='undefined')document.removeEventListener('visibilitychange',onVisibility)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="shown" class="bst-portal-intro" :class="`bst-portal-intro--${phase}`" role="dialog" aria-modal="true" :aria-label="tr('Вступительная анимация BST YURT RAVNAQI','BST YURT RAVNAQI kirish animatsiyasi','BST YURT RAVNAQI opening animation')">
      <div class="bst-portal-grain" aria-hidden="true"></div>
      <div class="bst-portal-starfield" aria-hidden="true">
        <span v-for="i in 16" :key="i" class="bst-portal-star" :style="{left:`${(i*43)%93+3}%`,top:`${(i*37)%88+5}%`,animationDelay:`-${i*.21}s`}"></span>
      </div>
      <div class="bst-portal-topbar">
        <div class="bst-portal-identity"><img src="/bst-logo.jpg" alt=""/><span><strong>BST <b>YURT RAVNAQI</b></strong><small>BUXORO SOLIQ TEXNIKUMI</small></span></div>
        <button ref="skipButton" type="button" class="bst-portal-skip" @click="skip">{{tr('Пропустить','Ötkazib yuborish','Skip intro')}} <ArrowUpRight :size="16"/></button>
      </div>
      <div class="bst-portal-stage" aria-hidden="true">
        <div class="bst-portal-visual">
          <div class="bst-portal-aura"></div>
          <div class="bst-portal-ring bst-portal-ring--outer"></div>
          <div class="bst-portal-ring bst-portal-ring--spun"></div>
          <div class="bst-portal-ring bst-portal-ring--inner"></div>
          <div class="bst-portal-orbit bst-portal-orbit--one"></div>
          <div class="bst-portal-orbit bst-portal-orbit--two"></div>
          <div class="bst-portal-window">
            <img v-for="(src,i) in photos" :key="src" :src="src" :class="{'is-visible':i===photo}" alt="" :fetchpriority="i===0?'high':'auto'"/>
            <div class="bst-portal-window-tint"></div>
            <img class="bst-portal-window-mark" src="/campus/bst-watermark.png" alt=""/>
          </div>
          <div class="bst-portal-arc bst-portal-arc--one"></div>
          <div class="bst-portal-arc bst-portal-arc--two"></div>
          <div class="bst-portal-tick bst-portal-tick--north"></div>
          <div class="bst-portal-tick bst-portal-tick--south"></div>
        </div>
      </div>
      <div class="bst-portal-caption">
        <span class="bst-portal-kicker">BST / DIGITAL PORTAL / 2026</span>
        <h2>{{tr('НАЧНИТЕ СВОЁ БУДУЩЕЕ ВМЕСТЕ С НАМИ.','KELAJAGINGIZNI BIZ BILAN BOŞLANG','START YOUR FUTURE WITH US.')}}</h2>
        <p>{{tr('Откройте свой путь в образовании.','Ta’limdagi öz yölingizni kashf eting.','Discover your path in education.')}}</p>
        <span class="bst-portal-progress"><i></i></span>
      </div>
      <div class="bst-portal-footer"><span>BUXORO / UZBEKISTAN</span><span>EXPLORE · DISCOVER · CREATE</span></div>
    </div>
  </Teleport>
</template>
