<script setup lang="ts">
import {computed,ref} from 'vue'
import {ArrowRight,ArrowUpRight,BookOpen,CheckCircle2,ExternalLink,GraduationCap,Landmark,Search,ShieldCheck,SlidersHorizontal,Building2} from 'lucide-vue-next'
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
 {id:'all',ru:'Все',uz:'Barçasi',en:'All fields'},
 {id:'economics',ru:'Экономика и финансы',uz:'Iqtisodiyot va moliya',en:'Business & finance'},
 {id:'it',ru:'IT',uz:'IT',en:'IT'},
 {id:'engineering',ru:'Инженерия',uz:'Muhandislik',en:'Engineering'},
 {id:'humanities',ru:'Гуманитарные науки',uz:'Gumanitar fanlar',en:'Humanities'},
 {id:'law',ru:'Право',uz:'Huquq',en:'Law'},
 {id:'medicine',ru:'Медицина',uz:'Tibbiyot',en:'Medicine'}
]
const cityLabels:Record<string,LocalText>={
 Toshkent:{ru:'Ташкент',uz:'Toşkent',en:'Tashkent'},
 Buxoro:{ru:'Бухара',uz:'Buxoro',en:'Bukhara'},
 Samarqand:{ru:'Самарканд',uz:'Samarqand',en:'Samarkand'}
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
  id:'tsue',name:'TDIU / TSUE',website:'https://tsue.uz/',logo:'https://oracle.akam.uz/frontend/web/upload/university/19.webp',initials:'TDIU',verified:true,
  description:{ru:'Ташкентский государственный экономический университет — важная образовательная связь для программ экономики, финансов и менеджмента.',uz:'Toşkent davlat iqtisodiyot universiteti iqtisodiyot, moliya va menejment yo‘nalishlari uchun muhim ta’lim hamkoridir.',en:'Tashkent State University of Economics is an important academic connection for economics, finance and management pathways.'}
 },
 {
  id:'uzum',name:'Uzum',website:'https://uzum.com/',logo:'https://eu-images.contentstack.com/v3/assets/blt7dacf616844cf077/blt6bf72a495035bb64/6891ddd9532f5668775a8fd0/Uzum_1280.png',initials:'UZUM',verified:true,
  description:{ru:'Цифровая экосистема торговли, логистики, fintech и IT. Полезна для стажировок, digital-навыков и понимания современных сервисов.',uz:'Savdo, logistika, fintech va IT bo‘yicha raqamli ekotizim. Amaliyot, digital ko‘nikmalar va zamonaviy servislarni tushunish uchun foydali.',en:'A digital ecosystem in commerce, logistics, fintech and IT that is useful for internships, digital skills and exposure to modern services.'}
 },
 {
  id:'nbu',name:'NBU / Özbekiston Milliy banki',website:'https://nbu.uz/',logo:'https://api.logobank.uz/media/logos_png/NBU-01_bdybU3Y.png',initials:'NBU',verified:true,
  description:{ru:'Национальный банк Узбекистана. Банковское дело, финансы, клиентские сервисы и работа с современными финансовыми продуктами.',uz:'Oʻzbekiston Milliy banki. Bank ishi, moliya, mijoz servisları va zamonaviy moliyaviy mahsulotlar bilan ishlash imkoniyati.',en:'The National Bank of Uzbekistan with pathways into banking, finance, client services and modern financial products.'}
 },
 {
  id:'mohe',name:'Oliy ta’lim, fan va innovatsiyalar vazirligi',website:'https://gov.uz/edu',logo:'/partners/mohe.svg',initials:'OTFIV',verified:true,
  description:{ru:'Министерство высшего образования, науки и инноваций формирует стратегию высшего образования и академического развития.',uz:'Oliy ta’lim, fan va innovatsiyalar vazirligi oliy ta’lim va akademik rivojlanish strategiyasini shakllantiradi.',en:'The Ministry of Higher Education, Science and Innovation shapes higher-education strategy and academic development.'}
 },
 {
  id:'mpe',name:'Maktabgacha va maktab ta’limi vazirligi',website:'https://gov.uz/oz/uzedu',logo:'/partners/mpe.svg',initials:'MMTV',verified:true,
  description:{ru:'Министерство дошкольного и школьного образования помогает выстраивать преемственность от школы к техникуму и дальше к вузу.',uz:'Maktabgacha va maktab ta’limi vazirligi maktabdan texnikumga va keyin oliygohga o‘tish uzviyligini qo‘llab-quvvatlaydi.',en:'The Ministry of Preschool and School Education supports smooth transition from school to college and onward to university.'}
 },
 {
  id:'tax',name:'Özbekiston Respublikasi Soliq qömitasi',website:'https://soliq.uz/',logo:'/partners/tax.svg',initials:'SQ',verified:true,
  description:{ru:'Налоговый комитет особенно важен для профилей BST: налоги, бухгалтерия, финансы и государственные цифровые сервисы.',uz:'Soliq qo‘mitasi BST yo‘nalishlari uchun ayniqsa muhim: soliq, buxgalteriya, moliya va davlat raqamli xizmatlari.',en:'The State Tax Committee is especially relevant to BST tracks in taxation, accounting, finance and public digital services.'}
 }
] as const
const partnerLoop=computed(()=>[...organizations,...organizations])
function hideBrokenLogo(event:Event){const img=event.target as HTMLImageElement;img.style.display='none'}
</script>

<template>
<div class="bst-opportunity-rebuild">
  <section class="bst-op-next" id="pathways">
    <div class="container">
      <div class="bst-op-heading">
        <div><span class="bst-op-eyebrow">01 / BST → UNIVERSITY</span><h2>{{t('ПОСЛЕ BST — В УНИВЕРСИТЕТ.','BSTdan keyin — universitet sari.','FROM BST TO UNIVERSITY.')}}</h2></div>
        <p>{{t('Диплом техникума может стать основой следующего шага. Выбирайте направление, готовьтесь к вступительным испытаниям и проверяйте актуальные правила приёма.','Texnikum diplomi keyingi qadam uchun asos bo‘lishi mumkin. Yo‘nalishni tanlang, qabul sinovlariga tayyorlan va amaldagi qoidalarni tekshir.','Your college experience can be the foundation for further study. Choose a field, prepare for admission and verify the latest requirements.')}}</p>
      </div>
      <div class="bst-op-steps">
        <article><span class="bst-op-step-index">01 / <BookOpen :size="21"/></span><h3>{{t('Выберите направление','Yo‘nalishni tanlang','Choose a field')}}</h3><p>{{t('Экономика, бухгалтерия, IT, инженерия и другие программы — сравните интересные варианты.','Iqtisodiyot, buxgalteriya, IT, muhandislik va boshqa dasturlarni solishtir.','Compare programs in economics, accounting, IT, engineering and other fields.')}}</p></article>
        <article><span class="bst-op-step-index">02 / <GraduationCap :size="21"/></span><h3>{{t('Проверьте правила','Qabul shartlarini tekshir','Check requirements')}}</h3><p>{{t('Уточни документы, язык, экзамены, сроки и условия на официальном сайте выбранного вуза.','Hujjatlar, til, imtihonlar va muddatlarni universitetning rasmiy saytida aniqla.','Review documents, exams, deadlines and language requirements on official university websites.')}}</p></article>
        <article><span class="bst-op-step-index">03 / <ArrowUpRight :size="21"/></span><h3>{{t('Подайте документы','Hujjat topshir','Apply')}}</h3><p>{{t('Используйте действующие способы поступления. Завершение BST само по себе не гарантирует зачисление.','Amaldagi qabul tartibidan foydalan. BSTni tugatish avtomatik qabulni kafolatlamaydi.','Apply through the current admissions process. A BST diploma alone does not guarantee admission.')}}</p></article>
      </div>
    </div>
  </section>

  <section class="bst-op-partners" id="partners">
    <div class="container">
      <div class="bst-op-heading bst-op-heading-dark"><div><span class="bst-op-eyebrow">02 / CONNECTIONS & INDUSTRY</span><h2>{{t('ПАРТНЁРЫ И ПРОФЕССИОНАЛЬНАЯ СРЕДА.','HAMKORLAR VA KASBIY MUHIT.','PARTNERS & PROFESSIONAL NETWORK.')}}</h2></div><p>{{t('Организации ниже показываются как непрерывная карусель: учебные, государственные и отраслевые связи, связанные с будущими возможностями студентов BST.','Quyidagi tashkilotlar uzluksiz karusel ko‘rinishida berilgan: BST talabalarining kelajak imkoniyatlari bilan bog‘liq ta’lim, davlat va soha aloqalari.','The organizations below are shown as a continuous carousel representing educational, public-sector and industry connections relevant to BST students’ future opportunities.')}}</p></div>

      <div class="bst-op-partner-marquee">
        <div class="bst-op-partner-track">
          <article v-for="(organization,index) in partnerLoop" :key="`${organization.id}-${index}`" class="bst-op-partner-card bst-op-partner-card-marquee">
            <div class="bst-op-partner-head"><span class="bst-op-logo"><span class="bst-op-fallback">{{organization.initials}}</span><img :src="organization.logo" :alt="`${organization.name} logo`" loading="lazy" referrerpolicy="no-referrer" @error="hideBrokenLogo"/></span><span :class="['bst-op-status',organization.verified?'verified':'pending']">{{organization.verified?t('Hamkor tarmog‘i','Hamkor tarmog‘i','Partner network'):t('Tasdiqlanmoqda','Tasdiqlanmoqda','Pending')}}</span></div>
            <h3>{{organization.name}}</h3><p>{{text(organization.description)}}</p>
            <a :href="organization.website" target="_blank" rel="noopener noreferrer" class="bst-op-link">{{t('Официальный сайт','Rasmiy sayt','Official website')}} <ArrowUpRight :size="17"/></a>
          </article>
        </div>
      </div>
      <p class="bst-op-source"><ShieldCheck :size="17"/> {{t('Карточки показывают потенциально полезные направления сотрудничества и среды, связанные с развитием студентов BST. Для официального публичного раздела партнёров при необходимости можно позже прикрепить подтверждающие документы или письма.','Kartochkalar BST talabalari rivoji uchun foydali bo‘lishi mumkin bo‘lgan hamkorlik va muhit yo‘nalishlarini ko‘rsatadi. Rasmiy hamkorlar bo‘limi uchun keyinroq tasdiqlovchi hujjatlar qo‘shish mumkin.','These cards present potentially useful connections and environments relevant to BST students’ growth. For a formal public partner section, documentary confirmations can be added later if needed.')}}</p>
    </div>
  </section>

  <section class="bst-op-universities" id="universities">
   <div class="container">
     <div class="bst-op-heading"><div><span class="bst-op-eyebrow">03 / HIGHER EDUCATION IN UZBEKISTAN</span><h2>{{t('КУДА МОЖНО ПОСТУПАТЬ?','QAYSI UNIVERSITETLARGA TOPSHIRISH MUMKIN?','WHICH UNIVERSITIES CAN YOU EXPLORE?')}}</h2></div><p>{{t('Известные вузы Узбекистана с разными направлениями. Это подборка для поиска, а не список гарантированного поступления или университетов-партнёров BST.','Oʻzbekistondagi taniqli universitetlar tanlovi. Bu kafolatli qabul yoki BST hamkorlari ro‘yxati emas.','Explore well-known universities in Uzbekistan. This is a curated discovery list, not an admission guarantee or a list of BST partner universities.')}}</p></div>
     <div class="bst-op-directory-tools">
       <label class="bst-op-search"><Search :size="18"/><input v-model="query" type="search" :placeholder="t('Найти университет, направление или город…','Universitet yoki yo‘nalishni izlang…','Search universities, subjects or cities…')" :aria-label="t('Поиск университетов','Universitet qidirish','Search universities')"/></label>
       <label class="bst-op-city-select"><Building2 :size="17"/><select v-model="selectedCity" :aria-label="t('Город','Shahar','City')"><option value="all">{{t('Все города','Barcha shaharlar','All cities')}}</option><option v-for="(label,city) in cityLabels" :key="city" :value="city">{{text(label)}}</option></select></label>
     </div>
     <div class="bst-op-filter-row" role="group" :aria-label="t('Направления обучения','Ta’lim yo‘nalishlari','Study fields')"><SlidersHorizontal :size="18"/><button v-for="filter in filters" :key="filter.id" type="button" :class="{'active':selectedTrack===filter.id}" :aria-pressed="selectedTrack===filter.id" @click="selectedTrack=filter.id">{{t(filter.ru,filter.uz,filter.en)}}</button></div>
     <div class="bst-op-directory-count">{{t('Найдено университетов','Topilgan universitetlar','Universities found')}} <strong>{{visibleUniversities.length}}</strong> / {{universities.length}}</div>
     <div v-if="visibleUniversities.length" class="bst-op-university-grid">
       <article v-for="(uni,index) in visibleUniversities" :key="uni.id" class="bst-op-university-card">
         <div class="bst-op-university-top"><span class="bst-op-university-logo"><span class="bst-op-fallback">{{uni.initials}}</span><img :src="uni.logo" :alt="`${text(uni.name)} logo`" loading="lazy" referrerpolicy="no-referrer" @error="hideBrokenLogo"/></span><span class="bst-op-university-index">{{String(index+1).padStart(2,'0')}} / UNI</span></div>
         <span class="bst-op-university-city"><Landmark :size="13"/> {{text(cityLabels[uni.city])}} · {{t(filters.find(f=>f.id===uni.track)?.ru||'',filters.find(f=>f.id===uni.track)?.uz||'',filters.find(f=>f.id===uni.track)?.en||'')}}</span>
         <h3>{{text(uni.name)}}</h3><p>{{text(uni.description)}}</p>
         <a :href="uni.website" target="_blank" rel="noopener noreferrer" class="bst-op-university-action">{{t('Узнать о поступлении','Qabul haqida bilish','Admissions information')}} <ArrowUpRight :size="17"/></a>
       </article>
     </div>
     <div v-else class="bst-op-empty"><h3>{{t('Ничего не найдено','Hech narsa topilmadi','Nothing found')}}</h3><p>{{t('Попробуйте убрать фильтры или изменить поисковый запрос.','Filtrlarni olib tashlab yoki qidiruv so‘zini o‘zgartirib ko‘ring.','Try clearing filters or changing your search.')}}</p></div>
     <p class="bst-op-catalog-note"><CheckCircle2 :size="17"/> {{t('Это подборка популярных вузов, а не полный реестр. Условия поступления, гранты и контракт лучше проверять на официальных сайтах.','Bu mashhur OTMlar tanlovi, to‘liq reyestr emas. Qabul, grant va kontrakt şartlarini rasmiy manbada tekşir.','Curated popular institutions, not the complete national register. Check admissions, fees, scholarships and any eligibility rules with the university.')}} <a href="https://studyin-uzbekistan.uz/universities" target="_blank" rel="noopener noreferrer">{{t('Расширенный список вузов','Kengroq OTM ro‘yxati','Browse more universities')}} <ArrowUpRight :size="14"/></a></p>
   </div>
  </section>

  <section class="bst-op-finale"><div class="container bst-op-finale-layout"><div class="bst-op-finale-photo"><img src="/campus/campus-community.webp" :alt="t('Учащиеся у техникума','Texnikum o‘quvchilari','Students at the college')" loading="lazy"/><img src="/campus/bst-watermark.png" alt="" aria-hidden="true" class="bst-op-finale-mark"/></div><div class="bst-op-finale-copy"><span class="bst-op-eyebrow">04 / YOUR NEXT CHAPTER</span><h2>{{t('НАЧНИТЕ С ВЫБОРА, А НЕ С ДОГАДОК.','TANLOVNI TAXMINDAN EMAS, BILIMDAN BOSHLANG.','START WITH DIRECTION, NOT GUESSWORK.')}}</h2><p>{{t('Пройдите профориентационный тест, узнайте свои интересы, сравните направления и выберите университет, требования которого подходят именно Вам.','Kasb tanlash testidan o‘ting, qiziqishlaringizni bilib oling, yo‘nalishlarni solishtiring va talablariga mos universitetni tanlang.','Take the career-interest assessment, compare study paths and explore universities whose entry requirements fit your plans.')}}</p><RouterLink to="/test" class="campus-hero-primary">{{t('Пройти тест','Testni boshlash','Take the assessment')}} <ArrowRight :size="19"/></RouterLink></div></div></section>
</div>
</template>
