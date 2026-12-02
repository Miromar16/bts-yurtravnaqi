<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useApp } from '../stores/app'
import { modernUz } from '../lib/uz'

// Keep the existing homepage-only intro policy and explicit preview controls.
const store = useApp()
const tr = (ru: string, uz: string, en: string) =>
  store.lang === 'ru' ? ru : store.lang === 'en' ? en : modernUz(uz)

function shouldStart() {
  if (typeof window === 'undefined') return false
  const mode = new URLSearchParams(window.location.search).get('intro')
  if (mode === '0' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return mode === '1' || ['/', '/index.html'].includes(window.location.pathname)
}

const shown = ref(shouldStart())
const revealing = ref(false)
const artwork = ref<HTMLImageElement | null>(null)
const skipButton = ref<HTMLButtonElement | null>(null)
const timers = new Set<ReturnType<typeof setTimeout>>()
let started = false
let locked = false
let shell: HTMLElement | null = null
let wasInert = false
let previousOverflow = ''
let previousFocus: HTMLElement | null = null

function schedule(callback: () => void, delay: number) {
  const timer = setTimeout(() => { timers.delete(timer); callback() }, delay)
  timers.add(timer)
}
function clearTimers() {
  for (const timer of timers) clearTimeout(timer)
  timers.clear()
}
function cleanup() {
  clearTimers()
  if (locked) {
    document.body.style.overflow = previousOverflow
    if (!wasInert) shell?.removeAttribute('inert')
    locked = false
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({ preventScroll: true })
  }
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('visibilitychange', onVisibility)
}
function finish() {
  shown.value = false
  cleanup()
}
function skip() {
  if (!shown.value || revealing.value) return
  clearTimers()
  revealing.value = true
  schedule(finish, 360)
}
function onLoaded() {
  if (!shown.value || revealing.value || started) return
  started = true
  // The source animation has been accelerated to about 5.5 seconds.
  schedule(skip, 5480)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') skip()
  if (event.key === 'Tab' && shown.value) {
    event.preventDefault()
    skipButton.value?.focus({ preventScroll: true })
  }
}
function onVisibility() { if (document.hidden) finish() }

onMounted(() => {
  if (!shown.value) return
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  shell = document.querySelector('.app-shell')
  wasInert = !!shell?.hasAttribute('inert')
  shell?.setAttribute('inert', '')
  locked = true
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('visibilitychange', onVisibility)
  skipButton.value?.focus({ preventScroll: true })
  // Never trap the visitor behind an unavailable/slow image.
  schedule(skip, 7500)
  if (artwork.value?.complete) {
    if (artwork.value.naturalWidth) onLoaded()
    else skip()
  }
})
onBeforeUnmount(cleanup)
</script>

<template>
  <Teleport to="body">
    <div v-if="shown" class="bst-logo-intro" :class="{ 'is-revealing': revealing }"
      role="dialog" aria-modal="true"
      :aria-label="tr('Вступительная анимация BST', 'BST kirish animatsiyasi', 'BST opening animation')">
      <img ref="artwork" class="bst-logo-intro__artwork" src="/campus/bst-logo-intro.webp"
        width="680" height="440" alt="Buxoro Soliq Texnikumi" fetchpriority="high"
        loading="eager" @load="onLoaded" @error="skip" />
      <button ref="skipButton" class="bst-logo-intro__skip" type="button" @click="skip">
        {{ tr('Пропустить', 'O‘tkazib yuborish', 'Skip intro') }} <span aria-hidden="true">↗</span>
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.bst-logo-intro {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  background: #0b0b49;
  overflow: hidden;
  opacity: 1;
  transition: opacity 340ms ease;
  isolation: isolate;
}
.bst-logo-intro.is-revealing { opacity: 0; pointer-events: none; }
.bst-logo-intro__artwork {
  display: block;
  width: min(680px, 82vw, 115vh);
  height: auto;
  max-height: 76vh;
  object-fit: contain;
  /* Blend the compressed image's outer pixels into the fullscreen background. */
  mask-image: linear-gradient(to right, transparent, black 2%, black 98%, transparent), linear-gradient(to bottom, transparent, black 2%, black 98%, transparent);
  mask-composite: intersect;
}
.bst-logo-intro__skip {
  position: absolute;
  top: max(24px, env(safe-area-inset-top));
  right: max(24px, env(safe-area-inset-right));
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 1px solid rgba(212, 175, 55, .48);
  background: transparent;
  color: #f3f2eb;
  padding: 12px 17px;
  min-height: 44px;
  font: 600 12px/1.4 Manrope, system-ui, sans-serif;
  cursor: pointer;
  transition: background .2s, color .2s;
}
.bst-logo-intro__skip:hover { background: #d4af37; color: #080c35; }
.bst-logo-intro__skip:focus-visible { outline: 2px solid #d4af37; outline-offset: 4px; }
@media (max-width: 600px) {
  .bst-logo-intro__artwork { width: min(92vw, 115vh); }
  .bst-logo-intro__skip { top: max(16px, env(safe-area-inset-top)); right: max(16px, env(safe-area-inset-right)); }
}
@media (prefers-reduced-motion: reduce) {
  .bst-logo-intro { transition: none; }
}
</style>
