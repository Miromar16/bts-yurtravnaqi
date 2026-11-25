<script setup lang="ts">
import {computed, nextTick, onMounted, onUnmounted, ref, type VNodeRef} from 'vue'
import {ArrowLeft, ArrowRight, MoveUpRight, Pause, Play} from 'lucide-vue-next'
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

type Multilingual = {ru:string; uz:string; en:string}
type Alumni = {
  name:string
  year:string
  educationYears?:string
  yearLabel?:Multilingual
  role:Multilingual
  story:Multilingual
  photo:string
  fallback:string
  submitted?:boolean
  student?:boolean
  displayLabel?:Multilingual
}

const store = useApp()
const tr = (ru:string, uz:string, en:string) => store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const localized=(copy:Multilingual)=>store.lang==='uz'?modernUz(copy.uz):copy[store.lang]
const displayName=(person:Alumni)=>person.displayLabel?localized(person.displayLabel):person.name
// Education years from other academies are not a BST graduation year.
const shownYear=(person:Alumni)=>person.educationYears||(person.year==='—'?'BST':person.year)
const shownYearLabel=(person:Alumni)=>person.yearLabel?localized(person.yearLabel):person.year==='—'?tr('ГОД УТОЧНЯЕТСЯ','BITIRGAN YILI ANIQLANMOQDA','GRADUATION YEAR PENDING'):person.student?tr('УЧИТСЯ В BST','BST O‘QUVCHISI','STUDIES AT BST'):tr('ГОД ВЫПУСКА','BITIRGAN YILI','CLASS OF')
// Real profiles supplied for the BST alumni section. Some source biographies
// do not state the college graduation year; do not infer a date from other education.
const alumni:Alumni[] = [
  {
    "name": "Soxibov Ulugbek",
    "year": "2025",
    "submitted": true,
    "role": {
      "ru": "Программист",
      "uz": "Dasturchi",
      "en": "Programmer"
    },
    "story": {
      "ru": "Окончил Buxoro Soliq Texnikumi в 2025 году. Работает программистом.",
      "uz": "2025-yilda Buxoro Soliq Texnikumini bitirgan. Hozir dasturchi bo‘lib ishlaydi.",
      "en": "Graduated from Buxoro Soliq Texnikumi in 2025. Works as a programmer."
    },
    "photo": "/alumni/soxibov-ulugbek.jpg",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Asadov Husniddin",
    "year": "2016",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "Davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Окончил Бухарский налоговый колледж в 2016 году. Работает в Налоговом комитете.",
      "uz": "2016-yilda Buxoro soliq kollejini bitirgan. Soliq qo‘mitasida faoliyat yuritadi.",
      "en": "Graduated from Bukhara Tax College in 2016. Works at the Tax Committee."
    },
    "photo": "/alumni/asadov-husniddin.webp?v=20261124-original",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Xusunov Bekzod",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "Davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник Бухарского налогового колледжа 2015 года. Работает в направлении взыскания налоговой задолженности.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Soliq qarzini undirish yo‘nalishida ishlaydi.",
      "en": "Graduated from Bukhara Tax College in 2015. Works in tax-debt recovery."
    },
    "photo": "/alumni/xusunov-bekzod.webp",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Safarov Sobir",
    "year": "2017",
    "submitted": true,
    "role": {
      "ru": "Главный специалист по управлению проектами",
      "uz": "Loyihalarni boshqarish bo‘yicha bosh mutaxassis",
      "en": "Senior project-management specialist"
    },
    "story": {
      "ru": "Окончил Бухарский налоговый колледж в 2017 году. Работает в научно-информационном центре «Yangi texnologiyalar».",
      "uz": "2017-yilda Buxoro soliq kollejini bitirgan. «Yangi texnologiyalar» ilmiy-axborot markazida ishlaydi.",
      "en": "Graduated from Bukhara Tax College in 2017. Works at the Yangi texnologiyalar research and information center."
    },
    "photo": "/alumni/safarov-sobir.webp?v=20261124-original",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Norpulotov Dilmurodjon",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Инспектор Бюро принудительного исполнения",
      "uz": "Majburiy ijro byurosi inspektori",
      "en": "Enforcement Bureau inspector"
    },
    "story": {
      "ru": "Обучался в Бухарском налоговом колледже в 2005–2009 годах. Работает в областном управлении Бюро принудительного исполнения.",
      "uz": "2005–2009-yillarda Buxoro soliq kollejida o‘qigan. Majburiy ijro byurosining viloyat boshqarmasida ishlaydi.",
      "en": "Studied at Bukhara Tax College in 2005–2009. Works at the regional Enforcement Bureau."
    },
    "photo": "/alumni/norpulotov-dilmurodjon.webp",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Fayziyev Farrux",
    "year": "—",
    "submitted": true,
    "role": {
      "ru": "Специалист центра повышения квалификации",
      "uz": "Malaka oshirish markazi mutaxassisi",
      "en": "Professional development specialist"
    },
    "story": {
      "ru": "В 2008 году окончил Налоговую академию, в 2013 году — Банковско-финансовую академию. Преподавал в Бухарском налоговом колледже. Работает в центре повышения квалификации при Налоговом комитете.",
      "uz": "2008-yilda Soliq akademiyasini, 2013-yilda Bank-moliya akademiyasini tamomlagan. Buxoro soliq kollejida dars bergan. Soliq qo‘mitasi huzuridagi malaka oshirish markazida ishlaydi.",
      "en": "Graduated from the Tax Academy in 2008 and the Banking and Finance Academy in 2013. Previously taught at Bukhara Tax College and works at a Tax Committee professional development center."
    },
    "photo": "/alumni/fayziyev-farrux.webp",
    "fallback": "/alumni/alumni-2.svg",
    "educationYears": "2008 / 2013",
    "yearLabel": {
      "ru": "ГОДЫ ОКОНЧАНИЯ АКАДЕМИЙ",
      "uz": "AKADEMIYALARNI BITIRGAN YILLARI",
      "en": "ACADEMY GRADUATION YEARS"
    }
  }
]
const rail = ref<HTMLElement|null>(null)
const track = ref<HTMLElement|null>(null)
const originalGroup = ref<HTMLElement|null>(null)
const active = ref(0)
const manualPaused = ref(false)
const dragging = ref(false)
const total = alumni.length
// Show every individual once; duplicate only the whole group for infinite scrolling.
const visualAlumni = alumni.map((person,index)=>({...person,tileId:index}))
const copies = ref(2)
const progress = computed(() => `${String(active.value+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}`)

// Truly continuous motion (pixels per second), instead of a 5-second jump.
// The complete sequence is duplicated: when it has passed, the track
// wraps back exactly one sequence width, giving a seamless infinite loop.
let frameId = 0
let previousTime = 0
let offset = 0
let cycleWidth = 0
let cardStep = 0
let manualDistance = 0
let pointerX = 0
let pointerId:number|null = null
let motionQuery:MediaQueryList|null = null
let reduceMotion = false
let observer:ResizeObserver|null = null

function mod(value:number, size:number){return size>0 ? ((value%size)+size)%size : 0}
const captureOriginalGroup: VNodeRef = (el) => { originalGroup.value = el instanceof HTMLElement ? el : null }
function measure(){
  if(!track.value || !originalGroup.value)return
  const gap=parseFloat(getComputedStyle(track.value).columnGap)||0
  cycleWidth=originalGroup.value.getBoundingClientRect().width + gap
  // Keep enough copies for ultrawide monitors as well as mobile screens.
  if(cycleWidth>0){
    const needed=Math.max(2,Math.ceil((rail.value?.clientWidth||0)/cycleWidth)+1)
    if(copies.value!==needed)copies.value=needed
  }
  const first=originalGroup.value.querySelector<HTMLElement>('.bst-showcase-item')
  const itemGap=parseFloat(getComputedStyle(originalGroup.value).columnGap)||0
  cardStep=(first?.getBoundingClientRect().width||270) + itemGap
  offset=mod(offset,cycleWidth)
  paint()
}
function paint(){
  if(!track.value)return
  track.value.style.transform=`translate3d(${-offset.toFixed(3)}px, 0, 0)`
  if(cardStep>0){
    const index=Math.floor((offset+cardStep*0.5)/cardStep)%total
    if(active.value!==index) active.value=index
  }
}
function animate(time:number){
  // Stop movement while the tab is hidden. Clamp the delta to avoid a jump
  // when someone returns to the site after minutes or hours.
  const seconds=previousTime?Math.min((time-previousTime)/1000,0.06):0
  previousTime=time
  const running=!reduceMotion && document.visibilityState==='visible' && !manualPaused.value && !dragging.value
  if(cycleWidth>0){
    if(running)offset=mod(offset+(window.innerWidth<680?31:43)*seconds,cycleWidth)
    if(Math.abs(manualDistance)>0.35){
      const part=manualDistance*Math.min(1,seconds*9)
      offset=mod(offset+part,cycleWidth)
      manualDistance-=part
    }else manualDistance=0
    paint()
  }
  frameId=requestAnimationFrame(animate)
}
function shift(direction:-1|1){
  if(cardStep<=0)return
  if(reduceMotion){offset=mod(offset+direction*cardStep,cycleWidth);paint();return}
  manualDistance += direction*cardStep
}
function next(){shift(1)}
function previous(){shift(-1)}
function go(index:number){
  if(cardStep<=0)return
  const target=mod(index,total)*cardStep
  let distance=mod(target-offset,cycleWidth)
  if(distance>cycleWidth/2)distance-=cycleWidth
  if(reduceMotion){offset=mod(offset+distance,cycleWidth);paint();return}
  manualDistance+=distance
}
function onPointerDown(event:PointerEvent){
  if(event.pointerType==='mouse' && event.button!==0)return
  dragging.value=true
  manualDistance=0
  pointerX=event.clientX
  pointerId=event.pointerId
  rail.value?.setPointerCapture(event.pointerId)
}
function onPointerMove(event:PointerEvent){
  if(!dragging.value || pointerId!==event.pointerId || cycleWidth<=0)return
  const delta=event.clientX-pointerX
  pointerX=event.clientX
  offset=mod(offset-delta,cycleWidth)
  paint()
}
function onPointerUp(event:PointerEvent){
  if(pointerId!==event.pointerId)return
  dragging.value=false
  pointerId=null
  if(rail.value?.hasPointerCapture(event.pointerId))rail.value.releasePointerCapture(event.pointerId)
}
function onKeydown(event:KeyboardEvent){
  if(event.key==='ArrowRight'){event.preventDefault();next()}
  if(event.key==='ArrowLeft'){event.preventDefault();previous()}
}
function fallback(event:Event,person:Alumni){
  const img=event.currentTarget as HTMLImageElement
  // Use a local SVG placeholder only if a portrait fails to load.
  const candidates=[person.photo,person.fallback]
  const current=img.getAttribute('src')||''
  const index=candidates.indexOf(current)
  const next=candidates[index+1]
  if(next)img.src=next
}
onMounted(async()=>{
  await nextTick()
  motionQuery=window.matchMedia('(prefers-reduced-motion: reduce)')
  reduceMotion=motionQuery.matches
  motionQuery.addEventListener('change',onMotionChange)
  measure()
  observer=new ResizeObserver(measure)
  if(originalGroup.value)observer.observe(originalGroup.value)
  frameId=requestAnimationFrame(animate)
})
function onMotionChange(event:MediaQueryListEvent){reduceMotion=event.matches;previousTime=0}
onUnmounted(()=>{
  cancelAnimationFrame(frameId)
  observer?.disconnect()
  motionQuery?.removeEventListener('change',onMotionChange)
})
</script>

<template>
<section id="graduates" class="bst-showcase"  :aria-label="tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')">
  <div class="container bst-showcase-heading">
    <div class="bst-showcase-eyebrow"><span class="bst-showcase-dot"></span> BST NAVIGATOR / ALUMNI</div>
    <h2>{{tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')}}<span class="bst-showcase-comma">,</span> <em>{{tr('наш повод гордиться','bizning faxrimiz','our pride')}}</em></h2>
    <p>{{tr('Истории выпускников Buxoro Soliq Texnikumi.',
    'Buxoro Soliq Texnikumi bitiruvchilari bilan tanishing.',
    'Meet graduates of Buxoro Soliq Texnikumi.')}}</p>
  </div>
  <div class="bst-showcase-gallery">
    <div ref="rail" class="bst-showcase-rail" role="region" tabindex="0"
      :aria-label="tr('Непрерывная лента выпускников','Bitiruvchilar karuseli','Continuously scrolling alumni carousel')"
      @keydown="onKeydown" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @lostpointercapture="onPointerUp">
      <div ref="track" class="bst-showcase-track">
        <div v-for="copy in copies" :key="copy" :ref="copy===1?captureOriginalGroup:undefined" class="bst-showcase-group" :aria-hidden="copy>1?'true':undefined">
          <article v-for="(person,index) in visualAlumni" :key="person.tileId" class="bst-showcase-item" :aria-hidden="copy>1?true:undefined">
            <div class="bst-showcase-stat">
              <div class="bst-showcase-stat-top"><span>{{String((index%total)+1).padStart(2,'0')}} / {{person.student?tr('УЧАЩИЙСЯ','O‘QUVCHI','STUDENT'):tr('ВЫПУСКНИК','BITIRUVCHI','GRADUATE')}}</span><MoveUpRight :size="15"/></div>
              <div class="bst-showcase-year" :class="{'bst-showcase-year--combined':person.educationYears}">{{shownYear(person)}}</div>
              <div class="bst-showcase-stat-bottom"><strong>{{displayName(person)}}</strong><span>{{shownYearLabel(person)}}</span></div>
            </div>
            <div class="bst-showcase-poster">
              <div class="bst-showcase-poster-lines" aria-hidden="true"></div>
              <img class="bst-showcase-portrait" :src="person.photo" :alt="displayName(person)" :loading="copy===2||index>3?'lazy':'eager'" decoding="async" @error="fallback($event,person)" draggable="false"/>
              <div class="bst-showcase-poster-shade"></div>
              <div class="bst-showcase-poster-logo"><span>BST</span><span>NAVIGATOR</span></div>
              <div class="bst-showcase-poster-number" :class="{'bst-showcase-poster-number--combined':person.educationYears}" aria-hidden="true">{{shownYear(person)}}</div>
              <div class="bst-showcase-poster-bottom">
                <span class="bst-showcase-poster-kicker">{{person.student?tr('УЧАЩИЙСЯ BST','BST O‘QUVCHISI','BST STUDENT'):tr('ИСТОРИЯ ВЫПУСКНИКА','BITIRUVCHI HIKOYASI','GRADUATE STORY')}}</span>
                <h3>{{displayName(person)}}</h3>
                <strong>{{localized(person.role)}}</strong>
                <p>{{localized(person.story)}}</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
    <div class="bst-showcase-edge bst-showcase-edge-left" aria-hidden="true"></div>
    <div class="bst-showcase-edge bst-showcase-edge-right" aria-hidden="true"></div>
  </div>
  <div class="container bst-showcase-controls">
    <div class="bst-showcase-progress"><span>{{progress}}</span><span>{{tr('Лента движется непрерывно — можно листать вручную','Lenta uzluksiz harakatlanadi — qo‘lda surish mumkin','Continuous motion — drag or use the arrows')}}</span></div>
    <div class="bst-showcase-pagination" role="group" :aria-label="tr('Выбрать карточку','Kartani tanlash','Select a card')">
      <button v-for="(person,index) in alumni" :key="person.name" type="button" :class="{active:active===index}" :aria-label="displayName(person)" :aria-pressed="active===index" @click="go(index)"></button>
    </div>
    <div class="bst-showcase-buttons">
      <button type="button" :aria-label="manualPaused?tr('Продолжить движение','Harakatni davom ettirish','Resume motion'):tr('Остановить движение','Harakatni to‘xtatish','Pause motion')"
        :aria-pressed="manualPaused" @click="manualPaused=!manualPaused">
        <Play v-if="manualPaused" :size="19"/><Pause v-else :size="19"/>
      </button>
      <button type="button" :aria-label="tr('Предыдущие','Oldingi','Previous')" @click="previous"><ArrowLeft :size="20"/></button>
      <button type="button" :aria-label="tr('Следующие','Keyingi','Next')" @click="next"><ArrowRight :size="20"/></button>
    </div>
  </div>
  <p class="container bst-showcase-disclaimer">* {{tr(
    'Фотографии и сведения предоставлены для размещения. Для некоторых участников год окончания колледжа требует уточнения.',
    'Suratlar va ma’lumotlar joylashtirish uchun taqdim etilgan. Ayrim ishtirokchilarning kollejni bitirgan yili aniqlashtirilmoqda.',
    'Photos and biographies were provided for publication. Graduation years for some participants remain to be confirmed.'
  )}}</p>
</section>
</template>
