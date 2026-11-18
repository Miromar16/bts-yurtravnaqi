<script setup lang="ts">
import {computed, nextTick, onMounted, onUnmounted, ref, type VNodeRef} from 'vue'
import {ArrowLeft, ArrowRight, MoveUpRight, Pause, Play} from 'lucide-vue-next'
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

type Multilingual = {ru:string; uz:string; en:string}
type Alumni = {
  name:string
  year:string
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
// Ulugbek's photo and graduation/job details were supplied by the project owner.
// The additional graduate photo, name and 2024 graduation year for Sodiqov Jahongir were supplied by the project owner.
// Other entries are fictional demo profiles. Verify permission before public release.
const alumni:Alumni[] = [
  {
    name:'Soxibov Ulugbek', year:'2025', submitted:true,
    role:{ru:'Программист',uz:'Dasturchi',en:'Programmer'},
    story:{
      ru:'Окончил Buxoro Soliq Texnikumi в 2025 году. Работает программистом.',
      uz:'2025-yilda Buxoro Soliq Texnikumini bitirgan. Hozir dasturchi bo‘lib ishlaydi.',
      en:'Graduated from Buxoro Soliq Texnikumi in 2025. Works as a programmer.'
    },
    photo:'/alumni/soxibov-ulugbek.jpg',
    fallback:'/alumni/alumni-2.svg'
  },
  {
    name:'Dilnoza Rahimova', year:'2025',
    role:{ru:'Финансы и аналитика',uz:'Moliya va tahlil',en:'Finance & analytics'},
    story:{ru:'Интересуется финансовым учётом и анализом данных.',uz:'Moliyaviy hisob va ma’lumotlar tahliliga qiziqadi.',en:'Explores financial reporting and data analytics.'},
    photo:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=640&h=930&fit=crop&crop=faces&auto=format&q=85',
    fallback:'/alumni/alumni-1.svg'
  },
  {
    name:'Shohruh Karimov', year:'2024',
    role:{ru:'Разработка сайтов',uz:'Web dasturlash',en:'Web development'},
    story:{ru:'Создаёт веб-проекты и изучает цифровые продукты.',uz:'Web-loyihalar yaratadi va raqamli mahsulotlarni o‘rganadi.',en:'Builds web projects and explores digital products.'},
    photo:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=640&h=930&fit=crop&crop=faces&auto=format&q=85',
    fallback:'/alumni/alumni-2.svg'
  },
  {
    // The project owner supplied this photo, name and graduation year.
    // Do not invent employment details.
    name:'Sodiqov Jahongir', year:'2024', submitted:true,
    role:{ru:'Выпускник BST',uz:'BST bitiruvchisi',en:'BST graduate'},
    story:{
      ru:'Sodiqov Jahongir окончил Buxoro Soliq Texnikumi в 2024 году.',
      uz:'Sodiqov Jahongir 2024-yilda Buxoro Soliq Texnikumini bitirgan.',
      en:'Sodiqov Jahongir graduated from Buxoro Soliq Texnikumi in 2024.'
    },
    photo:'/alumni/jahon_nogiron.jpg',
    fallback:'/alumni/alumni-3.svg'
  },
  {
    name:'Bekzod Nematov', year:'2023',
    role:{ru:'Аналитика данных',uz:'Ma’lumotlar tahlili',en:'Data analytics'},
    story:{ru:'Изучает таблицы, диаграммы и прикладную аналитику.',uz:'Jadvallar, diagrammalar va amaliy tahlilni o‘rganadi.',en:'Works with spreadsheets, charts and practical analysis.'},
    photo:'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=640&h=930&fit=crop&crop=faces&auto=format&q=85',
    fallback:'/alumni/alumni-4.svg'
  },
  {
    name:'Maftuna Rasulova', year:'2024',
    role:{ru:'Управление проектами',uz:'Loyihalarni boshqarish',en:'Project management'},
    story:{ru:'Любит командную работу и организацию полезных инициатив.',uz:'Jamoaviy ish va foydali tashabbuslarni tashkil etishga qiziqadi.',en:'Enjoys teamwork and organizing meaningful projects.'},
    photo:'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=640&h=930&fit=crop&crop=faces&auto=format&q=85',
    fallback:'/alumni/alumni-5.svg'
  },
  {
    name:'Azizbek Usmonov', year:'2025',
    role:{ru:'Цифровые технологии',uz:'Raqamli texnologiyalar',en:'Digital technologies'},
    story:{ru:'Исследует технологии и удобные решения для людей.',uz:'Texnologiyalar va odamlar uchun qulay yechimlarni izlaydi.',en:'Explores technology and solutions that help people.'},
    photo:'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=640&h=930&fit=crop&crop=faces&auto=format&q=85',
    fallback:'/alumni/alumni-6.svg'
  }
]
const rail = ref<HTMLElement|null>(null)
const track = ref<HTMLElement|null>(null)
const originalGroup = ref<HTMLElement|null>(null)
const active = ref(0)
const manualPaused = ref(false)
const dragging = ref(false)
const total = alumni.length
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
  // The supplied photo is named jahon_nogiron. Handle common file extensions
  // without replacing the owner's existing file inside public/alumni.
  const candidates=person.name==='Sodiqov Jahongir'
    ? ['/alumni/jahon_nogiron.jpg','/alumni/jahon_nogiron.jpeg','/alumni/jahon_nogiron.png','/alumni/jahon_nogiron.webp','/alumni/bst-student-portrait.webp',person.fallback]
    : [person.photo,person.fallback]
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
<section id="graduates" class="bst-showcase" :aria-label="tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')">
  <div class="container bst-showcase-heading">
    <div class="bst-showcase-eyebrow"><span class="bst-showcase-dot"></span> BST NAVIGATOR / ALUMNI</div>
    <h2>{{tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')}}<span class="bst-showcase-comma">,</span> <em>{{tr('наш повод гордиться','bizning faxrimiz','our pride')}}</em></h2>
    <p>{{tr('Знакомься с выпускниками и учащимися BST. Часть карточек пока демонстрационные.',
    'BST bitiruvchilari va o‘quvchilari bilan tanish. Ayrim kartalar hozircha namunaviy.',
    'Meet BST graduates. Some profiles are still fictional demos.')}}</p>
  </div>
  <div class="bst-showcase-gallery">
    <div ref="rail" class="bst-showcase-rail" role="region" tabindex="0"
      :aria-label="tr('Непрерывная лента выпускников','Bitiruvchilar karuseli','Continuously scrolling alumni carousel')"
      @keydown="onKeydown" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @lostpointercapture="onPointerUp">
      <div ref="track" class="bst-showcase-track">
        <div v-for="copy in copies" :key="copy" :ref="copy===1?captureOriginalGroup:undefined" class="bst-showcase-group" :aria-hidden="copy===2?'true':undefined">
          <article v-for="(person,index) in alumni" :key="person.name" class="bst-showcase-item">
            <div class="bst-showcase-stat">
              <div class="bst-showcase-stat-top"><span>{{String(index+1).padStart(2,'0')}} / {{person.student?tr('УЧАЩИЙСЯ','O‘QUVCHI','STUDENT'):tr('ВЫПУСКНИК','BITIRUVCHI','GRADUATE')}}</span><MoveUpRight :size="15"/></div>
              <div class="bst-showcase-year">{{person.year}}</div>
              <div class="bst-showcase-stat-bottom"><strong>{{displayName(person)}}</strong><span>{{person.student?tr('УЧИТСЯ В BST','BST O‘QUVCHISI','STUDIES AT BST'):tr('ГОД ВЫПУСКА','BITIRGAN YILI','CLASS OF')}}</span></div>
            </div>
            <div class="bst-showcase-poster">
              <div class="bst-showcase-poster-lines" aria-hidden="true"></div>
              <img class="bst-showcase-portrait" :src="person.photo" :alt="person.submitted ? displayName(person) : tr('Демонстрационный портрет','Namunaviy surat','Demo portrait') + ': ' + person.name" :loading="copy===2||index>3?'lazy':'eager'" decoding="async" @error="fallback($event,person)" draggable="false"/>
              <div class="bst-showcase-poster-shade"></div>
              <div class="bst-showcase-poster-logo"><span>BST</span><span>NAVIGATOR</span></div>
              <span v-if="!person.submitted" class="bst-showcase-demo">{{tr('ДЕМО', 'NAMUNA','DEMO')}}</span>
              <div class="bst-showcase-poster-number" aria-hidden="true">{{person.year}}</div>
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
  <p class="container bst-showcase-disclaimer">* {{tr('Фото и сведения о Soxibov Ulugbek, а также фотография учащегося, предоставлены для проекта и не проверялись независимо. Имя Sodiqov Jahongir предоставлено для проекта и независимо не проверялось. Остальные профили демонстрационные.',
  'Soxibov Ulugbek haqidagi ma’lumotlar va o‘quvchimizning surati loyiha uchun taqdim etilgan, mustaqil tekshirilmagan. Sodiqov Jahongir ismi loyiha uchun berilgan va mustaqil tekshirilmagan. Qolgan profillar namunaviy.',
  'Soxibov Ulugbek’s details and the second graduate photo were submitted for this project and have not been independently verified. The name and 2024 graduation year for Sodiqov Jahongir were supplied for the project and have not been independently verified. All other profiles are demos.')}}</p>
</section>
</template>
