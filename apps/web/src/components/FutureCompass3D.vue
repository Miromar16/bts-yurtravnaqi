<script setup lang="ts">
import {ref, computed} from 'vue'
import {Compass, ArrowUpRight, BrainCircuit, Code2, Calculator, Sparkles, GraduationCap, Route} from 'lucide-vue-next'
import {useApp} from '../stores/app'
const store = useApp()
const x = ref(0), y = ref(0)
const sceneStyle = computed(() => ({'--mouse-x': `${x.value}deg`, '--mouse-y': `${y.value}deg`}))
function move(e: PointerEvent) {
  if (e.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  x.value = Math.max(-1, Math.min(1,(e.clientX - r.left) / r.width * 2 - 1)) * 10
  y.value = Math.max(-1, Math.min(1,(e.clientY - r.top) / r.height * 2 - 1)) * -9
}
function reset(){x.value=0;y.value=0}
</script>
<template>
  <div class="future-universe" :style="sceneStyle" @pointermove="move" @pointerleave="reset" :aria-label="store.lang==='ru'?'Интерактивная 3D-карта образовательных маршрутов':store.lang==='en'?'Interactive 3D education path map':'Ta’lim kelajagining interaktiv 3D xaritasi'">
    <div class="cosmos-light"></div>
    <div class="cosmos-grid"></div>
    <div class="cosmos-cross cross-a">+</div><div class="cosmos-cross cross-b">+</div><div class="cosmos-cross cross-c">+</div>
    <div class="cosmos-coordinate">BST // {{store.lang==='ru'?'МИР ВОЗМОЖНОСТЕЙ':store.lang==='en'?'WORLD OF POSSIBILITIES':'IMKONIYATLAR OLAMI'}} <span>3D–01</span></div>
    <div class="cosmos-stage">
      <div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="orbit orbit-c"></div>
      <div class="orbit-dot dot-a"></div><div class="orbit-dot dot-b"></div>
      <div class="plane-shadow"></div>
      <div class="future-monolith">
        <div class="monolith-back"></div>
        <div class="monolith-side"></div>
        <div class="monolith-front">
          <div class="mono-top"><span>BST / FUTURE SYSTEM</span><Sparkles :size="15"/></div>
          <div class="mono-emblem"><Compass :size="88" :stroke-width="1"/><span class="emblem-core">✦</span></div>
          <div class="mono-caption"><small>{{store.label('НАПРАВЛЕНИЕ','YO‘NALISH')}}</small><strong>{{store.label('ВАШЕ.','SIZNIKI.')}}</strong></div>
          <div class="mono-footer"><span>EXPLORE YOUR POTENTIAL</span><ArrowUpRight :size="18"/></div>
        </div>
      </div>
      <div class="orbit-module module-math"><div class="module-icon"><Calculator :size="23"/></div><span>01 / {{store.label('АНАЛИТИКА','TAHLIL')}}</span><strong>89<span>/100</span></strong></div>
      <div class="orbit-module module-tech"><div class="module-icon"><Code2 :size="23"/></div><span>02 / {{store.label('ТЕХНОЛОГИИ','TEXNOLOGIYA')}}</span><strong>75<span>/100</span></strong></div>
      <div class="orbit-module module-future"><div class="module-icon"><GraduationCap :size="23"/></div><span>03 / {{store.label('ВАШ ПУТЬ','SIZNING YO‘LINGIZ')}}</span><Route :size="25" class="route-icon"/></div>
      <div class="float-symbol symbol-one"><BrainCircuit :size="25"/></div>
    </div>
    <div class="cosmos-bottom"><span>{{store.lang==='ru'?'ДВИГАЙТЕ КУРСОР, ЧТОБЫ ИССЛЕДОВАТЬ ↗':store.lang==='en'?'MOVE THE CURSOR TO EXPLORE ↗':'KÖRIŞ UÇUN KURSORNI HARAKATLANTIRING ↗'}}</span><span>{{store.lang==='ru'?'БУХАРА / 2026':store.lang==='en'?'BUKHARA / 2026':'BUXORO / 2026'}}</span></div>
  </div>
</template>
