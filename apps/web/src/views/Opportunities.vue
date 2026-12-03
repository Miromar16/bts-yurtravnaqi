<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount} from 'vue'
import {ArrowRight,ArrowUpRight,BookOpen,CheckCircle2,GraduationCap,Landmark,Search,SlidersHorizontal,Building2,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-vue-next'
import {universities,type LocalText} from '../data/opportunity-data'
import {modernUz} from '../lib/uz'
import {useApp} from '../stores/app'

const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const text=(copy:LocalText)=>store.lang==='uz'?modernUz(copy.uz):copy[store.lang]
const query=ref('')
const selectedTrack=ref('all')
const selectedCity=ref('all')
const filters=[
 {id:'all',ru:'Все',uz:'Barchasi',en:'All fields'},
 {id:'economics',ru:'Экономика и финансы',uz:'Iqtisodiyot va moliya',en:'Business & finance'},
 {id:'it',ru:'IT',uz:'IT',en:'IT'},
 {id:'engineering',ru:'Инженерия',uz:'Muhandislik',en:'Engineering'},
 {id:'humanities',ru:'Гуманитарные науки',uz:'Gumanitar fanlar',en:'Humanities'},
 {id:'law',ru:'Право',uz:'Huquq',en:'Law'},
 {id:'medicine',ru:'Медицина',uz:'Tibbiyot',en:'Medicine'}
] as const
const cityLabels:Record<string,LocalText>={
 Toshkent:{ru:'Ташкент',uz:'Toshkent',en:'Tashkent'},
 Buxoro:{ru:'Бухара',uz:'Buxoro',en:'Bukhara'}
}
const visibleUniversities=computed(()=>{
 const needle=query.value.toLocaleLowerCase().trim()
 return universities.filter(u=>{
  if(selectedTrack.value!=='all'&&selectedTrack.value!==u.track)return false
  if(selectedCity.value!=='all'&&selectedCity.value!==u.city)return false
  if(!needle)return true
  return [u.initials,u.name.ru,u.name.uz,u.name.en,u.description.ru,u.description.uz,u.description.en,u.city].join(' ').toLocaleLowerCase().includes(needle)
 })
})
const organizations=[
 {
  id:'it-park',name:'IT Park',website:'https://it-park.uz/',logo:'/partners/original/it-park-bukhara.jpg',initials:'ITP',verified:true,
  description:{ru:'Технологическая экосистема для стартапов, цифровых навыков, стажировок и развития IT-карьеры.',uz:'Startaplar, raqamli ko‘nikmalar, amaliyot va IT karyerasi rivoji uchun texnologik ekotizim.',en:'A technology ecosystem for startups, digital skills, internships and IT career growth.'}
 },
 {
  id:'orzu-tech',name:'Orzu Tech',website:'https://orzutech.uz/',logo:'/partners/original/orzu-tech.png',initials:'OT',verified:true,
  description:{ru:'Компания в сфере электроники, компьютерной техники, торговли и клиентского обслуживания.',uz:'Elektronika, kompyuter texnikasi, savdo va mijozlarga xizmat ko‘rsatish sohasidagi hamkor.',en:'An electronics and computer equipment retailer, relevant to trade and customer service.'}
 },
 {
  id:'nbu',name:'NBU Milliy Bank',website:'https://nbu.uz/',logo:'/partners/original/nbu-milliy-bank.png',initials:'NBU',verified:true,
  description:{ru:'Национальный банк: полезное направление для банковского дела, финансов и клиентских сервисов.',uz:'Milliy bank yo‘nalishi bank ishi, moliya va mijozlarga xizmat ko‘rsatish sohalari uchun foydali.',en:'A major finance partner relevant to banking, finance and customer-service pathways.'}
 },
 {
  id:'soliq',name:'Soliq qo‘mitasi',website:'https://soliq.uz/',logo:'/partners/original/soliq-qomitasi.png',initials:'SQ',verified:true,
  description:{ru:'Особенно актуален для направлений налогообложения, бухгалтерии, финансов и государственных цифровых сервисов.',uz:'Soliq, buxgalteriya, moliya va davlat raqamli xizmatlari yo‘nalishlari uchun ayniqsa dolzarb.',en:'Highly relevant for taxation, accounting, finance and public digital-service pathways.'}
 },
 {
  id:'poyi-kalon',name:'Poyi Kalon Logistik',website:'#',logo:'',initials:'PKL',verified:true,
  description:{ru:'Связан с логистикой, цепочками поставок и практико-ориентированными возможностями для профильных студентов.',uz:'Logistika, ta’minot zanjiri va amaliyotga yo‘naltirilgan imkoniyatlar bilan bog‘liq hamkor.',en:'Relevant to logistics, supply chains and practical exposure for students.'}
 },
 {
  id:'taraqqiyot',name:'Taraqqiyot Academy',website:'#',logo:'',initials:'TA',verified:true,
  description:{ru:'Академическая среда для развития, подготовки к обучению и дополнительным образовательным активностям.',uz:'Rivojlanish, tayyorgarlik va qo‘shimcha ta’lim faoliyatlari uchun akademik muhit.',en:'An academic development environment for preparation and extra learning activities.'}
 },
 {
  id:'bdt',name:'Bukhara Deliver Trade',website:'#',logo:'',initials:'BDT',verified:true,
  description:{ru:'Партнёрская среда, связанная с торговлей, доставкой, сервисом и деловыми процессами.',uz:'Savdo, yetkazib berish, servis va biznes jarayonlari bilan bog‘liq hamkorlik muhiti.',en:'A partner environment connected to trade, delivery, service and business operations.'}
 },
 {
  id:'pro-unity',name:'Pro Unity',website:'https://t.me/ProUnityuz',logo:'/partners/original/pro-unity.jpg',initials:'PU',verified:true,
  description:{ru:'Подходит для совместных образовательных проектов, soft skills и карьерных мероприятий.',uz:'Qo‘shma ta’lim loyihalari, soft skills va karyera tadbirlari uchun mos hamkor.',en:'A suitable partner for education projects, soft skills and career events.'}
 }
] as const
const partnerLoop=computed(()=>[...organizations,...organizations])
const partnerTrack=ref<HTMLElement|null>(null)
const partnerViewport=ref<HTMLElement|null>(null)
// Keep the animation at its initial position until the cards are in view.
const partnerInView=ref(false)
let partnerObserver:IntersectionObserver|null=null
let partnerStartTimer:number|undefined
function clearPartnerStartTimer(){
 if(partnerStartTimer!==undefined){window.clearTimeout(partnerStartTimer);partnerStartTimer=undefined}
}
onMounted(()=>{
 if(!partnerViewport.value||typeof IntersectionObserver==='undefined')return
 partnerObserver=new IntersectionObserver(([entry])=>{
  clearPartnerStartTimer()
  if(!entry?.isIntersecting||entry.intersectionRatio<0.5){partnerInView.value=false;return}
  // Give visitors a moment to see IT Park before the strip starts moving.
  partnerStartTimer=window.setTimeout(()=>{partnerStartTimer=undefined;partnerInView.value=true},1000)
 },{threshold:0.5})
 partnerObserver.observe(partnerViewport.value)
})
onBeforeUnmount(()=>{
 partnerObserver?.disconnect()
 clearPartnerStartTimer()
})
const partnerPaused=ref(typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const partnerDragging=ref(false)
let gesture:{id:number;x:number;y:number;time:number;animation:Animation;duration:number;distance:number}|null=null
let suppressPartnerClick=false
function partnerMotion(){
 const track=partnerTrack.value
 const first=track?.children[0] as HTMLElement|undefined
 const second=track?.children[1] as HTMLElement|undefined
 const duplicate=track?.children[organizations.length] as HTMLElement|undefined
 const animation=track?.getAnimations().find(a=>a.effect?.getTiming().iterations===Infinity)
 const duration=animation?.effect?.getComputedTiming().duration
 if(!first||!second||!duplicate||!animation||typeof duration!=='number'||duration<=0)return
 const distance=duplicate.offsetLeft-first.offsetLeft
 if(distance<=0)return
 return {animation,duration,distance,step:second.offsetLeft-first.offsetLeft}
}
function setPartnerTime(animation:Animation,time:number,duration:number){
 animation.currentTime=((time%duration)+duration)%duration
}
function movePartner(direction:number){
 const motion=partnerMotion()
 if(!motion)return
 partnerPaused.value=true
 const {animation,duration,distance,step}=motion
 setPartnerTime(animation,Number(animation.currentTime??0)+direction*step/distance*duration,duration)
}
function startPartnerDrag(event:PointerEvent){
 if(!event.isPrimary||event.button!==0)return
 suppressPartnerClick=false
 const motion=partnerMotion()
 if(!motion)return
 gesture={id:event.pointerId,x:event.clientX,y:event.clientY,time:Number(motion.animation.currentTime??0),...motion}
}
function movePartnerDrag(event:PointerEvent){
 if(!gesture||gesture.id!==event.pointerId)return
 const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y
 if(!partnerDragging.value){
  if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
  if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return
  partnerPaused.value=true
  partnerDragging.value=true
  suppressPartnerClick=true
  gesture.time=Number(gesture.animation.currentTime??0)
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
 }
 setPartnerTime(gesture.animation,gesture.time-dx/gesture.distance*gesture.duration,gesture.duration)
}
function endPartnerDrag(event:PointerEvent){
 if(!gesture||gesture.id!==event.pointerId)return
 gesture=null
 partnerDragging.value=false
}
function guardPartnerClick(event:MouseEvent){
 if(suppressPartnerClick&&event.detail!==0){event.preventDefault();event.stopPropagation();suppressPartnerClick=false}
}
function focusPartner(index:number){
 const motion=partnerMotion()
 if(!motion)return
 partnerPaused.value=true
 setPartnerTime(motion.animation,(index%organizations.length)*motion.step/motion.distance*motion.duration,motion.duration)
}
function hideBrokenLogo(event:Event){const img=event.target as HTMLImageElement;img.style.display='none'}
</script>

<template>
<div class="bst-opportunity-rebuild">
  <section class="bst-op-next" id="pathways">
    <div class="container">
      <div class="bst-op-heading">
        <div><h2>{{t('ПОСЛЕ BST — В УНИВЕРСИТЕТ.','BSTdan keyin — universitet sari.','FROM BST TO UNIVERSITY.')}}</h2></div>
        <p>{{t('Диплом техникума может стать основой следующего шага. Выбирайте направление, готовьтесь к вступительным испытаниям и проверяйте актуальные правила приёма.','Texnikum diplomi keyingi qadam uchun asos bo‘lishi mumkin. Yo‘nalishni tanlang, qabul sinovlariga tayyorlaning va amaldagi qoidalarni tekshiring.','Your college experience can be the foundation for further study. Choose a field, prepare for admission and verify the latest requirements.')}}</p>
      </div>
      <div class="bst-op-steps">
        <article><span class="bst-op-step-index">01 / <BookOpen :size="21"/></span><h3>{{t('Выберите направление','Yo‘nalishni tanlang','Choose a field')}}</h3><p>{{t('Экономика, бухгалтерия, IT, инженерия и другие программы — сравните интересные варианты.','Iqtisodiyot, buxgalteriya, IT, muhandislik va boshqa dasturlarni solishtiring.','Compare programs in economics, accounting, IT, engineering and other fields.')}}</p></article>
        <article><span class="bst-op-step-index">02 / <GraduationCap :size="21"/></span><h3>{{t('Проверьте правила','Qabul shartlarini tekshiring','Check requirements')}}</h3><p>{{t('Уточните документы, язык, экзамены, сроки и условия на официальном сайте выбранного вуза.','Hujjatlar, til, imtihonlar va muddatlarni tanlangan universitetning rasmiy saytida aniqlang.','Review documents, exams, deadlines and language requirements on official university websites.')}}</p></article>
        <article><span class="bst-op-step-index">03 / <ArrowUpRight :size="21"/></span><h3>{{t('Подайте документы','Hujjat topshiring','Apply')}}</h3><p>{{t('Используйте действующие способы поступления. Завершение BST само по себе не гарантирует зачисление.','Amaldagi qabul tartibidan foydalaning. BSTni tugatish avtomatik qabulni kafolatlamaydi.','Apply through the current admissions process. A BST diploma alone does not guarantee admission.')}}</p></article>
      </div>
    </div>
  </section>

  <section class="bst-op-partners" id="partners">
    <div class="container">
      <div class="bst-op-heading bst-op-heading-dark"><div><h2>{{t('ПАРТНЁРЫ И ПРОФЕССИОНАЛЬНАЯ СРЕДА.','HAMKORLAR VA KASBIY MUHIT.','PARTNERS & PROFESSIONAL NETWORK.')}}</h2></div><p>{{t('Организации-партнёры BST, представляющие различные профессиональные сферы.','BSTning turli kasbiy sohalardagi hamkor tashkilotlari bilan tanishing.','Meet BST’s partner organizations across different professional fields.')}}</p></div>

      <div class="bst-op-partner-controls" role="group" :aria-label="t('Управление каруселью','Karusel boshqaruvi','Carousel controls')">
        <button type="button" aria-controls="bst-partner-carousel" :aria-label="t('Предыдущий партнёр','Oldingi hamkor','Previous partner')" @click="movePartner(-1)"><ChevronLeft :size="22" aria-hidden="true"/></button>
        <button type="button" class="bst-op-partner-toggle" aria-controls="bst-partner-carousel" @click="partnerPaused=!partnerPaused">
          <Play v-if="partnerPaused" :size="17" aria-hidden="true"/><Pause v-else :size="17" aria-hidden="true"/>
          {{partnerPaused?t('Продолжить','Davom ettirish','Resume'):t('Пауза','Pauza','Pause')}}
        </button>
        <button type="button" aria-controls="bst-partner-carousel" :aria-label="t('Следующий партнёр','Keyingi hamkor','Next partner')" @click="movePartner(1)"><ChevronRight :size="22" aria-hidden="true"/></button>
      </div>
      <div id="bst-partner-carousel" ref="partnerViewport" class="bst-op-partner-marquee" :class="{'is-out-of-view':!partnerInView,'is-paused':partnerPaused,'is-dragging':partnerDragging}" role="region" :aria-label="t('Карусель партнёров','Hamkorlar karuseli','Partner carousel')" tabindex="0" @keydown.left.self.prevent="movePartner(-1)" @keydown.right.self.prevent="movePartner(1)" @pointerdown="startPartnerDrag" @pointermove="movePartnerDrag" @pointerup="endPartnerDrag" @pointercancel="endPartnerDrag" @lostpointercapture="endPartnerDrag" @pointerleave="!partnerDragging&&endPartnerDrag($event)" @click.capture="guardPartnerClick" @dragstart.prevent>
        <div ref="partnerTrack" class="bst-op-partner-track">
          <article v-for="(organization,index) in partnerLoop" :key="`${organization.id}-${index}`" class="bst-op-partner-card bst-op-partner-card-marquee" :aria-hidden="index>=organizations.length?true:undefined">
            <div class="bst-op-partner-head"><span class="bst-op-logo"><span class="bst-op-fallback">{{organization.initials}}</span><img v-if="organization.logo" :src="organization.logo" :alt="`${organization.name} logo`" loading="lazy" referrerpolicy="no-referrer" @error="hideBrokenLogo"/></span><span :class="['bst-op-status',organization.verified?'verified':'pending']">{{organization.verified?t('Партнёр','Hamkor','Partner'):t('Ожидает подтверждения','Tasdiqlanishi kutilmoqda','Pending')}}</span></div>
            <h3>{{organization.name}}</h3><p>{{text(organization.description)}}</p>
            <a v-if="organization.website.length > 1" :href="organization.website" target="_blank" rel="noopener noreferrer" class="bst-op-link" :tabindex="index>=organizations.length?-1:0" @focus="($event.target as HTMLElement).matches(':focus-visible')&&focusPartner(index)">{{t('Подробнее','Batafsil','Learn more')}} <ArrowUpRight :size="17"/></a>
          </article>
        </div>
      </div>
    </div>
  </section>

  <section class="bst-op-universities" id="universities">
   <div class="container">
     <div class="bst-op-heading"><div><h2>{{t('КУДА МОЖНО ПОСТУПАТЬ?','QAYSI UNIVERSITETLARGA TOPSHIRISH MUMKIN?','WHICH UNIVERSITIES CAN YOU EXPLORE?')}}</h2></div><p>{{t('Список обновлён: добавлены Ташкентский государственный экономический университет и университеты Бухарской области. Это навигационная подборка, а не гарантия поступления.', 'Ro‘yxat yangilandi: Toshkent davlat iqtisodiyot universiteti va Buxoro viloyatidagi universitetlar qo‘shildi. Bu yo‘naltiruvchi tanlov bo‘lib, qabul kafolati emas.', 'The list has been updated with Tashkent State University of Economics and universities in Bukhara region. It is a navigation list, not an admission guarantee.')}}</p></div>
     <div class="bst-op-directory-tools">
       <label class="bst-op-search"><Search :size="18"/><input v-model="query" type="search" :placeholder="t('Найти университет, направление или город…','Universitet, yo‘nalish yoki shaharni izlang…','Search universities, subjects or cities…')" :aria-label="t('Поиск университетов','Universitet qidiruvi','Search universities')"/></label>
       <label class="bst-op-city-select"><Building2 :size="17"/><select v-model="selectedCity" :aria-label="t('Город','Shahar','City')"><option value="all">{{t('Все города','Barcha shaharlar','All cities')}}</option><option v-for="(label,city) in cityLabels" :key="city" :value="city">{{text(label)}}</option></select></label>
     </div>
     <div class="bst-op-filter-row" role="group" :aria-label="t('Направления обучения','Ta’lim yo‘nalishlari','Study fields')"><SlidersHorizontal :size="18"/><button v-for="filter in filters" :key="filter.id" type="button" :class="{'active':selectedTrack===filter.id}" :aria-pressed="selectedTrack===filter.id" @click="selectedTrack=filter.id">{{t(filter.ru,filter.uz,filter.en)}}</button></div>
     <div class="bst-op-directory-count">{{t('Найдено университетов','Topilgan universitetlar','Universities found')}} <strong>{{visibleUniversities.length}}</strong> / {{universities.length}}</div>
     <div v-if="visibleUniversities.length" class="bst-op-university-grid">
       <article v-for="(uni,index) in visibleUniversities" :key="uni.id" class="bst-op-university-card">
         <div class="bst-op-university-top"><span :class="['bst-op-university-logo', {'bst-op-logo-dark': uni.id === 'acharya'}]"><span class="bst-op-fallback">{{uni.initials}}</span><img v-if="uni.logo" :src="uni.logo" :alt="`${text(uni.name)} logo`" loading="lazy" referrerpolicy="no-referrer" @error="hideBrokenLogo"/></span><span class="bst-op-university-index">{{String(index+1).padStart(2,'0')}} / UNI</span></div>
         <span class="bst-op-university-city"><Landmark :size="13"/> {{text(cityLabels[uni.city])}} · {{t(filters.find(f=>f.id===uni.track)?.ru||'',filters.find(f=>f.id===uni.track)?.uz||'',filters.find(f=>f.id===uni.track)?.en||'')}}</span>
         <h3>{{text(uni.name)}}</h3><p>{{text(uni.description)}}</p>
         <a :href="uni.website" target="_blank" rel="noopener noreferrer" class="bst-op-university-action">{{t('Узнать о поступлении','Qabul haqida ma’lumot','Admissions information')}} <ArrowUpRight :size="17"/></a>
       </article>
     </div>
     <div v-else class="bst-op-empty"><h3>{{t('Ничего не найдено','Hech narsa topilmadi','Nothing found')}}</h3><p>{{t('Попробуйте убрать фильтры или изменить поисковый запрос.','Filtrlarni olib tashlab yoki qidiruv so‘zini o‘zgartirib ko‘ring.','Try clearing filters or changing your search.')}}</p></div>
     <p class="bst-op-catalog-note"><CheckCircle2 :size="17"/> {{t('В карточках собраны ТГЭУ и университеты Бухарской области. Актуальные правила приёма, гранты и контракт обязательно проверяйте на официальных страницах вузов.','Kartochkalarda TDIU va Buxoro viloyatidagi universitetlar jamlandi. Qabul, grant va kontrakt shartlarini albatta rasmiy sahifalarda tekshiring.','These cards collect TSUE and universities in Bukhara region. Always verify admissions, fees and scholarship details on official pages.')}} <a href="https://studyin-uzbekistan.uz/universities/?region=2" target="_blank" rel="noopener noreferrer">{{t('Открыть расширенный список','Kengroq ro‘yxatni ochish','Browse the broader list')}} <ArrowUpRight :size="14"/></a></p>
   </div>
  </section>

  <section class="bst-op-finale"><div class="container bst-op-finale-layout"><div class="bst-op-finale-photo"><img src="/campus/campus-community.webp" :alt="t('Учащиеся у техникума','Texnikum o‘quvchilari','Students at the college')" loading="lazy"/><img src="/campus/bst-watermark.png" alt="" aria-hidden="true" class="bst-op-finale-mark"/></div><div class="bst-op-finale-copy"><h2>{{t('НАЧНИТЕ С ВЫБОРА, А НЕ С ДОГАДОК.','TANLOVNI TAXMINDAN EMAS, BILIMDAN BOSHLANG.','START WITH DIRECTION, NOT GUESSWORK.')}}</h2><p>{{t('Пройдите профориентационный тест, узнайте свои интересы, сравните направления и выберите университет, требования которого подходят именно Вам.','Kasb tanlash testidan o‘ting, qiziqishlaringizni bilib oling, yo‘nalishlarni solishtiring va talablariga mos universitetni tanlang.','Take the career-interest assessment, compare study paths and explore universities whose entry requirements fit your plans.')}}</p><RouterLink to="/test" class="campus-hero-primary">{{t('Пройти тест','Testni boshlash','Take the assessment')}} <ArrowRight :size="19"/></RouterLink></div></div></section>
</div>
</template>
