<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref} from 'vue'
import {useApp} from '../stores/app'
import {api} from '../lib/api'
import {programName,institutionName,cityLabel,specialtyDescription,durationLabel,programFormat} from '../lib/i18n'
import {modernUz} from '../lib/uz'
import {directionVisual} from '../lib/program-photos'
import CampusHero from '../components/CampusHero.vue'
import AlumniCarousel from '../components/AlumniCarousel.vue'
import {ArrowUpRight,ArrowDown,ArrowRight,Compass,BrainCircuit,ChartNoAxesCombined,Route,GraduationCap,Calculator,Code2,Users,Layers3,Check,ChevronDown,MoveUpRight,Sparkles,ShieldCheck,BookOpen,School,ScanSearch,Target,MapPinned,Lightbulb} from 'lucide-vue-next'
const store=useApp()
const tr=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const directionCaption=(program:any)=>{const copy=directionVisual(program).label;return store.lang==='uz'?modernUz(copy.uz):copy[store.lang]}
const programs=ref<any[]>([])
const programsLoading=ref(true),programsError=ref(''),programSearch=ref(''),expandedProgram=ref<string|null>(null),intakeFilter=ref<'all'|'NINE'|'ELEVEN'>('all')
const currentPrograms:Record<string,string>={
 'bank-inspector':'NINE','digital-data':'NINE','it-networks':'NINE','graphic-design':'NINE',
 taxation:'ELEVEN',logistics:'ELEVEN',cybersecurity:'ELEVEN',telecom:'ELEVEN'
}
const isCurrentBSTProgram=(p:any)=>p.institution?.nameUz?.toLocaleLowerCase().trim()==='buxoro soliq texnikumi'
 &&currentPrograms[p.specialty?.slug]===p.eligibleAfter
const filteredPrograms=computed(()=>programs.value.filter((p:any)=>isCurrentBSTProgram(p)&&(intakeFilter.value==='all'||p.eligibleAfter===intakeFilter.value)&&`${programName(p,store.lang)} ${institutionName(p.institution,store.lang)} ${specialtyDescription(p.specialty,store.lang)} ${cityLabel(p.institution.city,store.lang)}`.toLocaleLowerCase().includes(programSearch.value.trim().toLocaleLowerCase())))
const programIcons=[Calculator,Code2,Users,BookOpen,GraduationCap,Lightbulb]
const gradeText=(value:string)=>value==='BOTH'?tr('после 9 и 11 классов','9- va 11-sinfdan keyin','after grades 9 and 11'):value==='NINE'?tr('после 9 класса','9-sinfdan keyin','after grade 9'):tr('после 11 класса','11-sinfdan keyin','after grade 11')

async function loadPrograms(){programsLoading.value=true;programsError.value='';try{programs.value=(await api('/programs')).programs}catch(e:any){programsError.value=e?.message||'API unavailable'}finally{programsLoading.value=false}}
const opened=ref<number|null>(0)
let observer:IntersectionObserver|null=null
onMounted(async()=>{
  await loadPrograms()
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');observer?.unobserve(e.target)}}),{threshold:.09})
    document.querySelectorAll('.bst-reveal').forEach(el=>observer?.observe(el))
  } else document.querySelectorAll('.bst-reveal').forEach(el=>el.classList.add('in-view'))
})
onUnmounted(()=>observer?.disconnect())
const features=[
  {n:'01',icon:Users,ru:'ПОЗНАКОМИМСЯ',uz:'TANISHAMIZ',ruSub:'Выбираешь класс и делишься интересами.',uzSub:'Sinf va qiziqişlaringni tanlaysan.',en:'Meet you',enSub:'Pick your grade and tell us what interests you.'},
  {n:'02',icon:BrainCircuit,ru:'ИССЛЕДУЕМ',uz:'ÖRGANAMIZ',ruSub:'15 коротких вопросов без оценок.',uzSub:'Bahosiz 15 ta qisqa savol.',en:'Explore',enSub:'15 short questions, no grades.'},
  {n:'03',icon:ChartNoAxesCombined,ru:'НАХОДИМ',uz:'TOPAMIZ',ruSub:'Увидишь свой профиль интересов.',uzSub:'Qiziqişlaring profilini körasan.',en:'Discover',enSub:'See your personal interest profile.'},
  {n:'04',icon:Route,ru:'СТРОИМ ПУТЬ',uz:'YÖL QURAMIZ',ruSub:'Сравнишь варианты и первые шаги.',uzSub:'Yönaliş va dasturlarni soliştirasan.',en:'Plan ahead',enSub:'Compare programs and possible next steps.'}
]
const faqs=[
 {ru:'Тест действительно бесплатный?',uz:'Test rostdan ham bepulmi?',ar:'Да. Пройти тест и изучить рекомендации можно бесплатно и без регистрации.',au:'Ha, test va tavsiyalar bepul, röyxatdan ötiş şart emas.',en:'Is the assessment really free?',ae:'Yes. You can take it and review recommendations without creating an account.'},
 {ru:'Для учеников каких классов подходит тест?',uz:'Test qayşi sinf öquvçilari uçun?',ar:'Тест доступен для 5–11 классов. Ученики 5–8 классов изучают интересы и будущие направления, а правила поступления проверяются после окончания нужного класса.',au:'Test 5–11-sinf öquvçilari uçun. 5–8-sinflarda qiziqişlar va kelajak yönalişlari örganiladi, qabul şartlari esa keyin tekşiriladi.',en:'Which grades is the assessment for?',ae:'Students in grades 5–11 can take it. Grades 5–8 explore future study interests, while admission requirements apply after the required school grade.'},
 {ru:'Это настоящий искусственный интеллект?',uz:'Bu haqiqiy sun’iy intellektmi?',ar:'В первой версии рекомендации вычисляет локальный алгоритм по интересам, способностям и предпочтениям. Он объясняет, почему предложил каждый вариант.',au:'Birinçi versiyada tavsiyalar qiziqiş va qobiliyatlarni soliştiradigan mahalliy algoritm asosida hisoblanadi.',en:'Does it use real artificial intelligence?',ae:'The current version uses a local, explainable matching algorithm based on interests and preferences, not a remote AI model.'},
 {ru:'Результат гарантирует поступление?',uz:'Natija öqişga kirişni kafolatlaydimi?',ar:'Нет. Это инструмент исследования, не гарантия поступления. Условия программ нужно проверять в учебном заведении.',au:'Yöq. Natija yönaltiruvçi vosita, kiriş kafolati emas. Qabul şartlarini muassasadan tekşiring.',en:'Does a result guarantee admission?',ae:'No. This is guidance, not an admission guarantee. Always confirm requirements with the institution.'}
]
</script>
<template>
<div class="bst-landing">
  <CampusHero/>
  <AlumniCarousel/>

  <section id="discover" class="bst-intro-section bst-paper"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 01 / {{store.label('ПОЧЕМУ ЭТО ВАЖНО','NEGA BU MUHIM')}} ]</span><span>{{tr('БОЛЬШЕ, ЧЕМ ТЕСТ','ODDIY TEST EMAS','MORE THAN A QUIZ')}} ↗</span></div>
    <div class="bst-intro-grid"><div class="bst-reveal"><h2 class="bst-editorial-heading">{{store.label('БУДУЩЕЕ','KELAJAK')}}<br/><span class="heading-hollow">{{store.label('НЕ ЖДЁТ.','KUTMAYDI.')}}</span><br/><em>{{store.label('ТЫ —','SEN —')}}</em><br/>{{store.label('РЕШАЕШЬ.','TANLAYSAN.')}}</h2></div><div class="bst-intro-aside bst-reveal"><div class="asterisk-3d">✳</div><h3>{{store.label('Никто не знает твой путь лучше тебя.','O‘z yo‘lingni sendan yaxshi hech kim bilmaydi.')}}</h3><p>{{store.label('Никаких случайных советов. Никаких ярлыков. Только твои интересы, способности и реальные образовательные возможности.','Tasodifiy maslahatlar va yorliqlar yo‘q. Faqat qiziqishlaring, qobiliyatlaring va ta’lim imkoniyatlari.')}}</p><RouterLink to="/test" class="bst-underlined">{{store.label('Начни исследование','Tadqiqotni boshla')}}<ArrowUpRight :size="19"/></RouterLink></div></div>
    <div class="bst-number-band bst-reveal"><div><strong>15<span>.</span></strong><span>{{store.label('ВОПРОСОВ О ТЕБЕ','SEN HAQINGDA SAVOLLAR')}}</span></div><div><strong>02<span>.</span></strong><span>{{store.label('МАРШРУТА ОБРАЗОВАНИЯ','TA’LIM YO‘NALISHI')}}</span></div><div><strong>∞</strong><span>{{store.label('ПУТЕЙ ПОПРОБОВАТЬ СЕБЯ','IMKONIYATLAR')}}</span></div></div>
  </div></section>

  <section class="bst-steps-section bst-paper" id="how"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 02 / {{store.label('КАК ЭТО РАБОТАЕТ','QANDAY ISHLAYDI')}} ]</span><span>{{tr('ЧЕТЫРЕ ШАГА / ОДНА ЦЕЛЬ','TÖRT QADAM / BIR MAQSAD','FOUR STEPS / ONE GOAL')}}</span></div><div class="bst-heading-row bst-reveal"><div><span class="bst-kicker">EXPLORE / DISCOVER / DECIDE</span><h2 class="bst-section-heading">{{store.label('ПРОСТО.','OSON.')}}<br/><em>{{store.label('НО ТОЧНО','LEKIN')}}</em> <span>✳</span></h2></div><p>{{store.label('Всё устроено как путешествие: от первых вопросов до вариантов, которые стоит изучить.', 'Hammasi sayohat kabi: ilk savollardan o‘zingga mos yo‘nalishlargacha.')}}</p></div>
    <div class="bst-steps-grid"><div v-for="(f,i) in features" :key="f.n" class="bst-step-tile bst-reveal"><div class="step-card-top"><span>BST / {{f.n}}</span><MoveUpRight :size="19"/></div><div class="step-3d-icon"><component :is="f.icon" :size="48" :stroke-width="1.2"/></div><div class="step-tile-bottom"><span>{{f.n}} // NEXT STEP</span><h3>{{tr(f.ru,f.uz,f.en)}}</h3><p>{{tr(f.ruSub,f.uzSub,f.enSub)}}</p></div></div></div>
  </div></section>

  <section class="bst-dark-manifest"><div class="manifest-perspective"></div><div class="container"><div class="bst-section-meta bst-meta-light bst-reveal"><span>[ 03 / CAREER DNA ]</span><span>{{tr('ТВОИ ИНТЕРЕСЫ. ТВОЯ КАРТА.','AQLING. XARITANG.','YOUR MIND. YOUR MAP.')}}</span></div><div class="bst-manifest-top bst-reveal"><h2>{{store.label('НЕ УГАДЫВАЙ','TAXMIN QILMA')}}<span class="manifest-gold">.</span><br/><span class="manifest-outline">{{store.label('ИССЛЕДУЙ.','KASHF ET.')}}</span></h2><div class="manifest-badge"><span>✳</span><small>CAREER<br/>DNA</small></div></div><div class="bst-manifest-columns"><div class="bst-manifest-copy bst-reveal"><p>{{store.label('Алгоритм анализирует интересы, способности и предпочтения — и объясняет каждый вывод понятными словами.','Algoritm qiziqish, qobiliyat va afzalliklaringni tahlil qilib, har bir tavsiyani tushuntiradi.')}}</p><RouterLink to="/test" class="bst-big-cta gold-cta">{{store.label('ПОПРОБОВАТЬ ТЕСТ','TESTNI BOSHLASH')}}<span><ArrowUpRight :size="22"/></span></RouterLink></div><div class="bst-career-visual bst-reveal"><div class="dna-3d-disc"><div class="dna-ring outer"></div><div class="dna-ring middle"></div><div class="dna-ring inner"></div><div class="dna-center"><BrainCircuit :size="55" :stroke-width="1.3"/></div></div><div class="dna-names"><span>ANALYTICS 89</span><span>TECH 75</span><span>COMMUNICATION 64</span><span>CREATIVITY 51</span></div><div class="dna-sample">{{store.label('ПРИМЕР ВИЗУАЛИЗАЦИИ','NAMUNA VIZUALIZATSIYA')}}</div></div></div>
  </div></section>

  <section id="directions" class="bst-program-section bst-paper bst-home-directions"><div class="container">
    <div class="bst-section-meta bst-reveal"><span>[ 04 / {{tr('НАПРАВЛЕНИЯ','YÖNALIŞLAR','PROGRAMS')}} ]</span><span>BST / {{tr('ПОИСК И ВЫБОР','QIDIRUV VA TANLOV','EXPLORE & CHOOSE')}}</span></div>
    <div class="bst-heading-row bst-reveal"><div><span class="bst-kicker">STUDY / DISCOVER / CHOOSE</span><h2 class="bst-section-heading">{{tr('ВСЕ','BARÇA','ALL')}}<br/><em>{{tr('НАПРАВЛЕНИЯ.','YÖNALIŞLAR.','PROGRAMS.')}}</em></h2></div><p class="bst-directions-intro">{{tr('Все программы каталога собраны здесь. Найди интересное направление и изучи его прямо на главной.','Barcha katalog dasturlari şu yerda. Yönalişlarni top va ma’lumotni shu sahifada örgan.','The complete program directory is here. Find a field of study and explore the details on this page.')}}</p></div>
    <div class="bst-intake-filter" role="group" :aria-label="tr('После какого класса','Qaysi sinfdan keyin','Entry after grade')">
      <button type="button" :class="{active:intakeFilter==='all'}" :aria-pressed="intakeFilter==='all'" @click="intakeFilter='all'">{{tr('Все 8 направлений','8 ta yönaliş','All 8 programs')}}</button>
      <button type="button" :class="{active:intakeFilter==='NINE'}" :aria-pressed="intakeFilter==='NINE'" @click="intakeFilter='NINE'">{{tr('После 9 класса','9-sinfdan keyin','After grade 9')}}</button>
      <button type="button" :class="{active:intakeFilter==='ELEVEN'}" :aria-pressed="intakeFilter==='ELEVEN'" @click="intakeFilter='ELEVEN'">{{tr('После 11 класса','11-sinfdan keyin','After grade 11')}}</button>
    </div>
    <div class="bst-directions-toolbar"><label class="bst-directions-search"><ScanSearch :size="21"/><input v-model="programSearch" type="search" :placeholder="tr('Поиск по направлениям и учреждениям…','Yönaliş yoki muassasa böyiça qidiruv…','Search programs and institutions…')" :aria-label="tr('Поиск направлений','Yönalişlarni qidiriş','Search programs')"/></label><span class="bst-directions-count">{{tr('НАЙДЕНО','TOPILDI','FOUND')}} <strong>{{filteredPrograms.length}}</strong></span></div>
    <p v-if="programsLoading" class="bst-directions-status" role="status">{{tr('Загружаем направления…','Yönalişlar yuklanmoqda…','Loading programs…')}}</p>
    <div v-else-if="programsError" class="bst-directions-status" role="alert"><span>{{tr('Не удалось загрузить каталог. Проверь запуск backend.','Katalogni yuklab bölmadi. Backendni tekşiring.','Could not load programs. Check the local backend.')}}</span><button type="button" @click="loadPrograms">{{tr('Повторить','Qayta uriniş','Retry')}}</button></div>
    <p v-else-if="!filteredPrograms.length" class="bst-directions-status">{{tr('По запросу ничего не найдено.','Sörov böyiça heç narsa topilmadi.','No matching programs found.')}}</p>
    <div v-else class="bst-program-grid all-directions-grid"><article v-for="(p,i) in filteredPrograms" :key="p.id" class="bst-program-card bst-direction-card" :class="'program-theme-'+(i%3)">
      <div class="bst-card-head"><span>EDU / {{String(i+1).padStart(2,'0')}}</span><span class="bst-direction-demo">{{tr("Данные для проверки","Ma’lumot tekşiriladi","Verify data")}}</span></div>
      <div class="bst-direction-photo">
        <img :src="directionVisual(p).src" :alt="directionCaption(p)" :style="{objectPosition:directionVisual(p).position}" loading="lazy"/>
        <span class="bst-direction-photo-badge">{{ directionCaption(p) }}</span>
        <div class="bst-direction-icon-badge"><component :is="programIcons[i%programIcons.length]" :size="28" :stroke-width="1.7"/></div>
      </div>
      <div class="bst-program-label"><span>{{institutionName(p.institution,store.lang)}} · {{cityLabel(p.institution.city,store.lang)}}</span><h3>{{programName(p,store.lang)}}</h3><p class="bst-direction-grade">{{gradeText(p.eligibleAfter)}} · {{programFormat(p,store.lang)}}<template v-if="p.duration"> · {{durationLabel(p.duration,store.lang)}}</template></p><button type="button" class="bst-direction-details-toggle" :aria-expanded="expandedProgram===p.id" @click="expandedProgram=expandedProgram===p.id?null:p.id">{{expandedProgram===p.id?tr('Скрыть описание','Tavsifni yopiş','Hide details'):tr('Подробнее','Batafsil','View details')}} <ArrowUpRight :size="17"/></button></div>
      <div v-if="expandedProgram===p.id" class="bst-direction-details"><p>{{specialtyDescription(p.specialty,store.lang)}}</p><span>{{tr('Статус: демонстрационная программа. Условия поступления уточняются.','Holat: namuna dastur. Qabul şartlarini aniqlang.','Status: demo program. Verify admission requirements.')}}</span></div>
    </article></div>
    <p class="bst-directions-caveat">* {{tr('Программы показаны для демонстрации. Официальный перечень, сроки и условия поступления необходимо уточнять у техникума.','Dasturlar namuna sifatida körsatilgan. Rasmiy röyxat, muddat va qabul şartlarini texnikumdan aniqlang.','Programs are illustrative. Confirm official offerings, schedules and admission requirements with the institution.')}}</p>
  </div></section>

  <section class="bst-faq-section bst-paper"><div class="container bst-faq-grid"><div class="bst-reveal"><div class="bst-section-meta"><span>[ 06 / FAQ ]</span></div><h2>{{store.label('ВОПРОСЫ','SAVOLLAR')}}<span>✳</span></h2><p>{{store.label('Всё, что стоит знать до старта.','Boshlashdan oldin bilish kerak bo‘lganlar.')}}</p><img src="/bst-logo.jpg" alt="Buxoro Soliq Texnikumi" class="bst-faq-logo"/></div><div class="bst-faq-list bst-reveal"><div v-for="(f,i) in faqs" :key="i" class="bst-faq-item" :class="{active:opened===i}"><button :aria-expanded="opened===i" @click="opened=opened===i?null:i"><small>0{{i+1}}</small><strong>{{tr(f.ru,f.uz,f.en)}}</strong><ChevronDown :size="23"/></button><div v-if="opened===i" class="bst-faq-answer">{{tr(f.ar,f.au,f.ae)}}</div></div></div></div></section>
  <section class="bst-last-cta"><div class="bst-last-lines"></div><div class="container"><div class="bst-section-meta bst-meta-light"><span>{{tr('ГОТОВЫ / НАЧИНАЕМ','TAYYOR / BOSHLADIK','READY / LET’S GO')}}</span><span>BUXORO SOLIQ TEXNIKUMI</span></div><h2>{{store.label('ХВАТИТ','ENDI')}}<br/>{{store.label('ГАДАТЬ','BOSHLAYMIZ')}}<span>✳</span></h2><div class="bst-last-row"><p>{{store.label('Первый шаг к будущему — узнать себя.','Kelajakka birinchi qadam — o‘zingni anglash.')}}</p><RouterLink to="/test" class="bst-big-cta gold-cta">{{store.label('НАЧАТЬ ТЕСТ','TESTNI BOSHLASH')}} <span><ArrowUpRight :size="28"/></span></RouterLink></div></div></section>
</div>
</template>
