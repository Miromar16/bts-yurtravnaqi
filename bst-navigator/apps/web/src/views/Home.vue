<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref} from 'vue'
import {useApp} from '../stores/app'
import {api} from '../lib/api'
import FutureCompass3D from '../components/FutureCompass3D.vue'
import {ArrowUpRight,ArrowDown,ArrowRight,Compass,BrainCircuit,ChartNoAxesCombined,Route,GraduationCap,Calculator,Code2,Users,Layers3,Check,ChevronDown,MoveUpRight,Sparkles,ShieldCheck,BookOpen,School,ScanSearch,Target,MapPinned,Lightbulb} from 'lucide-vue-next'
const store=useApp()
const programs=ref<any[]>([])
const opened=ref<number|null>(0)
const choice=ref<9|11>(9)
let observer:IntersectionObserver|null=null
onMounted(async()=>{
  try{programs.value=(await api('/programs')).programs.slice(0,4)}catch{}
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');observer?.unobserve(e.target)}}),{threshold:.09})
    document.querySelectorAll('.bst-reveal').forEach(el=>observer?.observe(el))
  } else document.querySelectorAll('.bst-reveal').forEach(el=>el.classList.add('in-view'))
})
onUnmounted(()=>observer?.disconnect())
const features=[
  {n:'01',icon:Users,ru:'ПОЗНАКОМИМСЯ',uz:'TANISHAMIZ',ruSub:'Выбираешь класс и делишься интересами.',uzSub:'Sinf va qiziqishlaringni tanlaysan.'},
  {n:'02',icon:BrainCircuit,ru:'ИССЛЕДУЕМ',uz:'O‘RGANAMIZ',ruSub:'30 продуманных вопросов без оценок.',uzSub:'Bahosiz 30 ta puxta savol.'},
  {n:'03',icon:ChartNoAxesCombined,ru:'НАХОДИМ',uz:'TOPAMIZ',ruSub:'Увидишь свой профиль интересов.',uzSub:'Qiziqishlaring profilini ko‘rasan.'},
  {n:'04',icon:Route,ru:'СТРОИМ ПУТЬ',uz:'YO‘L QURAMIZ',ruSub:'Сравнишь варианты и первые шаги.',uzSub:'Yo‘nalish va dasturlarni solishtirasan.'}
]
const faqs=[
 {ru:'Тест действительно бесплатный?',uz:'Test rostdan ham bepulmi?',ar:'Да. Пройти тест и изучить рекомендации можно бесплатно и без регистрации.',au:'Ha, test va tavsiyalar bepul, ro‘yxatdan o‘tish shart emas.'},
 {ru:'Подходит после 9-го класса?',uz:'9-sinfdan keyin ham mosmi?',ar:'Да. Маршруты после 9-го и 11-го класса различаются. Платформа учитывает этот выбор.',au:'Ha. Platforma 9- va 11-sinflar uchun alohida ta’lim yo‘llarini taklif qiladi.'},
 {ru:'Это настоящий искусственный интеллект?',uz:'Bu haqiqiy sun’iy intellektmi?',ar:'В первой версии рекомендации вычисляет локальный алгоритм по интересам, способностям и предпочтениям. Он объясняет, почему предложил каждый вариант.',au:'Birinchi versiyada tavsiyalar qiziqish va qobiliyatlarni solishtiradigan mahalliy algoritm asosida hisoblanadi.'},
 {ru:'Результат гарантирует поступление?',uz:'Natija o‘qishga kirishni kafolatlaydimi?',ar:'Нет. Это инструмент исследования, не гарантия поступления. Условия программ нужно проверять в учебном заведении.',au:'Yo‘q. Natija yo‘naltiruvchi vosita, kirish kafolati emas. Qabul shartlarini muassasadan tekshiring.'}
]
const track=computed(()=>choice.value===9?
 [{n:'01',ru:'9 КЛАСС',uz:'9-SINF'},{n:'02',ru:'ТЕХНИКУМ',uz:'TEXNIKUM'},{n:'03',ru:'ПРАКТИКА',uz:'AMALIYOT'},{n:'04',ru:'ПРОФЕССИЯ',uz:'KASB'}]:
 [{n:'01',ru:'11 КЛАСС',uz:'11-SINF'},{n:'02',ru:'УЧЁБА',uz:'TA’LIM'},{n:'03',ru:'СТАЖИРОВКА',uz:'AMALIYOT'},{n:'04',ru:'КАРЬЕРА',uz:'KARYERA'}])
const disciplines=[{icon:Calculator,ru:'Финансы и аналитика',uz:'Moliya va tahlil',code:'FIN / 01'},{icon:Code2,ru:'IT и технологии',uz:'IT va texnologiyalar',code:'TEC / 02'},{icon:Users,ru:'Коммуникации',uz:'Muloqot',code:'COM / 03'}]
</script>
<template>
<div class="bst-landing">
  <section class="bst-hero" id="top">
    <div class="hero-noise-layer"></div>
    <div class="bst-hero-side">EDUCATION / CAREER / YOUR WAY — 2026</div>
    <div class="container bst-hero-inner">
      <div class="hero-micro"><span><i class="signal-dot"></i> BST / EDUCATION NAVIGATOR</span><span class="hero-micro-right">[ BUXORO · UZBEKISTAN ]</span></div>
      <div class="bst-hero-grid">
        <div class="bst-hero-left">
          <p class="hero-intro-tag">{{store.label('ТВОЁ БУДУЩЕЕ — ТВОИ ПРАВИЛА','KELAJAGING — O‘Z QO‘LINGDA')}}</p>
          <h1>{{store.label('НЕ ПРОСТО','SHUNCHAKI')}}<br/><span class="text-outline">{{store.label('ВЫБИРАЙ.','TANLAMA.')}}</span><br/><span class="h1-gold">{{store.label('НАХОДИ','O‘Z YO‘LINGNI')}}</span><span class="h1-spark">✳</span><br/><span>{{store.label('СВОЁ.','TOP.')}}</span></h1>
          <p class="bst-hero-lead">{{store.label('30 вопросов, которые помогут понять себя. Исследуй способности, открой новые направления и построй собственный маршрут после 9-го или 11-го класса.','30 ta savol orqali o‘zingni yaxshiroq tushun. Qobiliyatlaringni kashf et va 9- yoki 11-sinfdan keyingi yo‘lingni top.')}}</p>
          <div class="bst-hero-actions"><RouterLink to="/test" class="bst-big-cta">{{store.label('НАЙТИ СВОЙ ПУТЬ','O‘Z YO‘LIMNI TOPISH')}}<span><ArrowUpRight :size="24"/></span></RouterLink><a href="#discover" class="bst-scroll-link">{{store.label('УЗНАТЬ БОЛЬШЕ','BATAFSIL')}} <ArrowDown :size="17"/></a></div>
          <div class="bst-hero-under"><span class="tiny-outline-circle"><Check :size="12"/></span>{{store.label('БЕСПЛАТНО · БЕЗ РЕГИСТРАЦИИ · 2 ЯЗЫКА','BEPUL · RO‘YXATSIZ · 2 TIL')}}</div>
        </div>
        <div class="bst-hero-right"><FutureCompass3D/></div>
      </div>
      <div class="bst-hero-footer"><span>01 / 06 — FUTURE IS YOURS</span><span>{{store.label('ЛИСТАЙ ВНИЗ','PASTGA O‘T')}} ↓</span><span>BUXORO SOLIQ TEXNIKUMI</span></div>
    </div>
  </section>
  <div class="bst-ticker"><div class="ticker-track" aria-hidden="true"><span v-for="n in 6" :key="n">FIND YOUR WAY <b>✳</b> THINK BIG <b>↗</b> CREATE YOUR FUTURE <b>✳</b></span></div></div>

  <section id="discover" class="bst-intro-section bst-paper"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 01 / {{store.label('ПОЧЕМУ ЭТО ВАЖНО','NEGA BU MUHIM')}} ]</span><span>NOT ANOTHER BORING TEST ↗</span></div>
    <div class="bst-intro-grid"><div class="bst-reveal"><h2 class="bst-editorial-heading">{{store.label('БУДУЩЕЕ','KELAJAK')}}<br/><span class="heading-hollow">{{store.label('НЕ ЖДЁТ.','KUTMAYDI.')}}</span><br/><em>{{store.label('ТЫ —','SEN —')}}</em><br/>{{store.label('РЕШАЕШЬ.','TANLAYSAN.')}}</h2></div><div class="bst-intro-aside bst-reveal"><div class="asterisk-3d">✳</div><h3>{{store.label('Никто не знает твой путь лучше тебя.','O‘z yo‘lingni sendan yaxshi hech kim bilmaydi.')}}</h3><p>{{store.label('Никаких случайных советов. Никаких ярлыков. Только твои интересы, способности и реальные образовательные возможности.','Tasodifiy maslahatlar va yorliqlar yo‘q. Faqat qiziqishlaring, qobiliyatlaring va ta’lim imkoniyatlari.')}}</p><RouterLink to="/test" class="bst-underlined">{{store.label('Начни исследование','Tadqiqotni boshla')}}<ArrowUpRight :size="19"/></RouterLink></div></div>
    <div class="bst-number-band bst-reveal"><div><strong>30<span>+</span></strong><span>{{store.label('ВОПРОСОВ О ТЕБЕ','SEN HAQINGDA SAVOLLAR')}}</span></div><div><strong>02<span>.</span></strong><span>{{store.label('МАРШРУТА ОБРАЗОВАНИЯ','TA’LIM YO‘NALISHI')}}</span></div><div><strong>∞</strong><span>{{store.label('ПУТЕЙ ПОПРОБОВАТЬ СЕБЯ','IMKONIYATLAR')}}</span></div></div>
  </div></section>

  <section class="bst-steps-section bst-paper" id="how"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 02 / {{store.label('КАК ЭТО РАБОТАЕТ','QANDAY ISHLAYDI')}} ]</span><span>FOUR STEPS / ONE DIRECTION</span></div><div class="bst-heading-row bst-reveal"><div><span class="bst-kicker">EXPLORE / DISCOVER / DECIDE</span><h2 class="bst-section-heading">{{store.label('ПРОСТО.','OSON.')}}<br/><em>{{store.label('НО ТОЧНО','LEKIN')}}</em> <span>✳</span></h2></div><p>{{store.label('Всё устроено как путешествие: от первых вопросов до вариантов, которые стоит изучить.', 'Hammasi sayohat kabi: ilk savollardan o‘zingga mos yo‘nalishlargacha.')}}</p></div>
    <div class="bst-steps-grid"><div v-for="(f,i) in features" :key="f.n" class="bst-step-tile bst-reveal"><div class="step-card-top"><span>BST / {{f.n}}</span><MoveUpRight :size="19"/></div><div class="step-3d-icon"><component :is="f.icon" :size="48" :stroke-width="1.2"/></div><div class="step-tile-bottom"><span>{{f.n}} // NEXT STEP</span><h3>{{store.lang==='ru'?f.ru:f.uz}}</h3><p>{{store.lang==='ru'?f.ruSub:f.uzSub}}</p></div></div></div>
  </div></section>

  <section class="bst-dark-manifest"><div class="manifest-perspective"></div><div class="container"><div class="bst-section-meta bst-meta-light bst-reveal"><span>[ 03 / CAREER DNA ]</span><span>YOUR MIND. YOUR MAP.</span></div><div class="bst-manifest-top bst-reveal"><h2>{{store.label('НЕ УГАДЫВАЙ','TAXMIN QILMA')}}<span class="manifest-gold">.</span><br/><span class="manifest-outline">{{store.label('ИССЛЕДУЙ.','KASHF ET.')}}</span></h2><div class="manifest-badge"><span>✳</span><small>CAREER<br/>DNA</small></div></div><div class="bst-manifest-columns"><div class="bst-manifest-copy bst-reveal"><p>{{store.label('Алгоритм анализирует интересы, способности и предпочтения — и объясняет каждый вывод понятными словами.','Algoritm qiziqish, qobiliyat va afzalliklaringni tahlil qilib, har bir tavsiyani tushuntiradi.')}}</p><RouterLink to="/test" class="bst-big-cta gold-cta">{{store.label('ПОПРОБОВАТЬ ТЕСТ','TESTNI BOSHLASH')}}<span><ArrowUpRight :size="22"/></span></RouterLink></div><div class="bst-career-visual bst-reveal"><div class="dna-3d-disc"><div class="dna-ring outer"></div><div class="dna-ring middle"></div><div class="dna-ring inner"></div><div class="dna-center"><BrainCircuit :size="55" :stroke-width="1.3"/></div></div><div class="dna-names"><span>ANALYTICS 89</span><span>TECH 75</span><span>COMMUNICATION 64</span><span>CREATIVITY 51</span></div><div class="dna-sample">{{store.label('ПРИМЕР ВИЗУАЛИЗАЦИИ','NAMUNA VIZUALIZATSIYA')}}</div></div></div>
  </div></section>

  <section class="bst-program-section bst-paper"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 04 / {{store.label('НАПРАВЛЕНИЯ','YO‘NALISHLAR')}} ]</span><span>OPTIONS NOT LIMITS ↗</span></div><div class="bst-heading-row bst-reveal"><div><span class="bst-kicker">POSSIBILITIES / INFINITE</span><h2 class="bst-section-heading">{{store.label('У КАЖДОГО','HAR KIMNING')}}<br/><em>{{store.label('СВОЙ ПУТЬ.','O‘Z YO‘LI.')}}</em></h2></div><RouterLink to="/catalog" class="bst-round-link">{{store.label('Весь каталог','Barcha dasturlar')}} <ArrowUpRight :size="20"/></RouterLink></div>
    <div class="bst-program-grid"><RouterLink v-for="(p,i) in (programs.length?programs:disciplines)" :key="i" :to="p.id?`/institutions/${p.institution.id}`:'/catalog'" class="bst-program-card bst-reveal" :class="'program-theme-'+i"><div class="bst-card-head"><span>EDU / {{String(i+1).padStart(2,'0')}}</span><ArrowUpRight :size="22"/></div><div class="program-3d-object"><div class="program-object-back"></div><div class="program-object-front"><component :is="disciplines[i%disciplines.length].icon" :size="67" :stroke-width="1"/></div></div><div class="bst-program-label"><span>{{p.id?(store.lang==='ru'?p.institution.nameRu:p.institution.nameUz):'BST / CATALOG'}}</span><h3>{{p.id?(store.lang==='ru'?p.nameRu:p.nameUz):(store.lang==='ru'?p.ru:p.uz)}}</h3><p>{{p.id?store.label('Посмотреть программу','Dasturni ko‘rish'):store.label('Исследовать направление','Yo‘nalishni o‘rganish')}} ↗</p></div><div class="sample-flag">{{store.label('ДЕМО','DEMO')}}</div></RouterLink></div>
    <RouterLink to="/catalog" class="bst-wide-link">{{store.label('ИССЛЕДОВАТЬ ВЕСЬ КАТАЛОГ','BARCHA DASTURLARNI KO‘RISH')}} <ArrowUpRight :size="27"/></RouterLink>
  </div></section>

  <section class="bst-route-section"><div class="container"><div class="bst-section-meta bst-reveal"><span>[ 05 / {{store.label('КАРТА БУДУЩЕГО','KELAJAK XARITASI')}} ]</span><span>FUTURE PATH SIMULATOR</span></div><div class="bst-route-heading bst-reveal"><h2>{{store.label('ТВОЯ','SENING')}}<br/><em>{{store.label('ТРАЕКТОРИЯ.','YO‘LING.')}}</em></h2><div><p>{{store.label('Сценарии после школы могут быть разными. Переключи класс и посмотри, как меняется маршрут.','Maktabdan keyingi yo‘llar turlicha. Sinfni o‘zgartir va yo‘lingni ko‘r.')}}</p><div class="bst-grade-switch"><button :class="{active:choice===9}" @click="choice=9">09 / {{store.label('КЛАСС','SINF')}}</button><button :class="{active:choice===11}" @click="choice=11">11 / {{store.label('КЛАСС','SINF')}}</button></div></div></div>
    <div class="bst-route-steps"><div v-for="(s,i) in track" :key="s.n" class="bst-route-block"><div class="route-block-index">{{s.n}} / 04 <ArrowUpRight :size="17"/></div><div class="route-block-cube"><span>{{['✳','◇','↗','✓'][i]}}</span></div><h3>{{store.lang==='ru'?s.ru:s.uz}}</h3><small>PATH / {{s.n}}</small></div></div><p class="bst-route-disclaimer">{{store.label('Иллюстративные маршруты — конкретные требования и условия поступления зависят от программы.', 'Namunaviy yo‘llar — haqiqiy qabul shartlari dasturga bog‘liq.')}}</p>
  </div></section>

  <section class="bst-faq-section bst-paper"><div class="container bst-faq-grid"><div class="bst-reveal"><div class="bst-section-meta"><span>[ 06 / FAQ ]</span></div><h2>{{store.label('ВОПРОСЫ','SAVOLLAR')}}<span>✳</span></h2><p>{{store.label('Всё, что стоит знать до старта.','Boshlashdan oldin bilish kerak bo‘lganlar.')}}</p><img src="/bst-logo.jpg" alt="Buxoro Soliq Texnikumi" class="bst-faq-logo"/></div><div class="bst-faq-list bst-reveal"><div v-for="(f,i) in faqs" :key="i" class="bst-faq-item" :class="{active:opened===i}"><button :aria-expanded="opened===i" @click="opened=opened===i?null:i"><small>0{{i+1}}</small><strong>{{store.lang==='ru'?f.ru:f.uz}}</strong><ChevronDown :size="23"/></button><div v-if="opened===i" class="bst-faq-answer">{{store.lang==='ru'?f.ar:f.au}}</div></div></div></div></section>
  <section class="bst-last-cta"><div class="bst-last-lines"></div><div class="container"><div class="bst-section-meta bst-meta-light"><span>READY / SET / GO</span><span>BUXORO SOLIQ TEXNIKUMI</span></div><h2>{{store.label('ХВАТИТ','ENDI')}}<br/>{{store.label('ГАДАТЬ','BOSHLAYMIZ')}}<span>✳</span></h2><div class="bst-last-row"><p>{{store.label('Первый шаг к будущему — узнать себя.','Kelajakka birinchi qadam — o‘zingni anglash.')}}</p><RouterLink to="/test" class="bst-big-cta gold-cta">{{store.label('НАЧАТЬ ТЕСТ','TESTNI BOSHLASH')}} <span><ArrowUpRight :size="28"/></span></RouterLink></div></div></section>
</div>
</template>
