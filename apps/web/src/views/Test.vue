<script setup lang="ts">
import {ref,computed,onMounted} from 'vue'
import {useRouter} from 'vue-router'
import {useApp} from '../stores/app'
import {api,post,put,ApiError} from '../lib/api'
import {questionPrompt,questionOption,sectionLabel,cityLabel} from '../lib/i18n'
import {ArrowLeft,ArrowRight,ArrowUpRight,GraduationCap,School,BookOpen,BrainCircuit,Compass,Check,Save,Lightbulb,RotateCcw,ShieldCheck} from 'lucide-vue-next'
const store=useApp(),router=useRouter()
const telegramNotice=ref(''),telegramError=ref(''),telegramConnected=ref(false)
const stage=ref<'intro'|'quiz'>('intro'),test=ref<any>(null),session=ref<any>(null),index=ref(0),saving=ref(false),error=ref(''),loading=ref(true)
const grades=[5,6,7,8,9,10,11]
const grade=ref<number>(9),nickname=ref(''),city=ref('Buxoro'),move=ref(false),mode=ref('any'),selected=ref<Record<string,string[]>>({})
const question=computed(()=>test.value?.questions?.[index.value])
const questionOptions=computed<any[]>(()=>question.value?.options||[])
const total=computed(()=>test.value?.questions?.length||15)
const answered=computed(()=>Object.values(selected.value).filter(a=>a?.length>0).length)
const currentAnswer=computed(()=>question.value?selected.value[question.value.id]||[]:[])
const pct=computed(()=>Math.round(answered.value/Math.max(1,total.value)*100))
const steps=['interests','skills','scenarios','preferences','plans']
const titles:Record<string,{ru:string,uz:string}>={interests:{ru:'Твои интересы',uz:'Qiziqishlaring'},skills:{ru:'Твои способности',uz:'Qobiliyatlaring'},scenarios:{ru:'Реальные ситуации',uz:'Hayotiy vaziyatlar'},preferences:{ru:'Предпочтения',uz:'Afzalliklaring'},plans:{ru:'Планы на будущее',uz:'Kelajak rejalaring'}}
const shortText=(ru:string,uz:string)=>store.label(ru,uz)
const sectionTitle=computed(()=>sectionLabel(question.value?.section||'interests',store.lang))
async function load(){
 loading.value=true;error.value=''
 try{
  test.value=await api('/tests/current')
  const id=localStorage.getItem('bst-active-session')
  if(!id)return
  let response:any
  try{response=await api(`/tests/sessions/${id}`)}catch(e){
   if(e instanceof ApiError&&[401,403,404].includes(e.status)){localStorage.removeItem('bst-active-session');return}
   throw e
  }
  if(response.session.completedAt){localStorage.removeItem('bst-active-session');return}
  if(response.session.testVersionId!==test.value.id)test.value=await api(`/tests/versions/${response.session.testVersionId}`)
  session.value=response.session;grade.value=session.value.grade;city.value=session.value.city||'';nickname.value=session.value.nickname||'';move.value=session.value.willingToMove;mode.value=session.value.preferredMode
  selected.value={}
  for(const a of response.session.answers)selected.value[a.questionId]=JSON.parse(a.selectedIdsJson)
  const first=test.value.questions.findIndex((q:any)=>!selected.value[q.id]?.length)
  index.value=Math.max(0,first===-1?total.value-1:first);stage.value='quiz'
 }catch(e:any){error.value=e.message;test.value=null}finally{loading.value=false}
}
async function initialize(){
 loading.value=true;error.value=''
 const url=new URL(window.location.href)
 const token=url.searchParams.get('bst_login')||new URLSearchParams(url.hash.slice(1)).get('bst_login')
 if(token){
  const botLang=(url.searchParams.get('lang')||new URLSearchParams(url.hash.slice(1)).get('lang'))
  if(botLang==='uz'||botLang==='ru'||botLang==='en')store.setLang(botLang)
  url.searchParams.delete('bst_login')
  url.searchParams.delete('lang');if(new URLSearchParams(url.hash.slice(1)).has('bst_login'))url.hash=''
  window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
  try{
   await post('/telegram/consume',{token})
   localStorage.removeItem('bst-active-session') // Start a fresh test for this verified Telegram user.
   await store.checkAuth()
   telegramConnected.value=true
   telegramNotice.value=store.lang==='ru'?'Телефон подтверждён через Telegram. Выбери класс и начни тест.':store.lang==='en'?'Phone verified through Telegram. Select your grade and start the test.':'Telefon Telegram orqali tasdiqlandi. Sinfni tanla va testni boshla.'
  }catch(e:any){
   telegramError.value=store.lang==='ru'?'Ссылка из Telegram недействительна или устарела. Вернись в бот и нажми «Начать тест» ещё раз.':store.lang==='en'?'The Telegram link has expired or was used. Return to the bot and request a new test link.':'Telegram havolasi eskirgan yoki ishlatilgan. Botga qaytib, test havolasini qaytadan oling.'
  }
 }
 const authChecked=await store.checkAuth()
 if(!authChecked){error.value=store.authError;test.value=null;loading.value=false;return}
 if(!store.user || store.user.role!=='student'){
  localStorage.removeItem('bst-active-session')
  await router.replace({path:'/login',query:{redirect:'/test'}})
  return
 }
 await load()
}
onMounted(initialize)
async function start(){if(!store.user){await router.push({path:'/login',query:{redirect:'/test'}});return}saving.value=true;error.value='';try{const response:any=await post('/tests/sessions',{grade:grade.value,nickname:nickname.value,city:city.value,language:'uz',willingToMove:move.value,preferredMode:mode.value});session.value=response.session;localStorage.setItem('bst-active-session',session.value.id);selected.value={};index.value=0;stage.value='quiz'}catch(e:any){error.value=e.message}finally{saving.value=false}}
async function choose(id:string){if(saving.value||!question.value)return;const q=question.value;const list=q.kind==='multi'?(currentAnswer.value.includes(id)?currentAnswer.value.filter((v:string)=>v!==id):[...currentAnswer.value,id]):[id];selected.value={...selected.value,[q.id]:list};saving.value=true;error.value='';try{await put(`/tests/sessions/${session.value.id}/answers`,{questionId:q.id,selectedIds:list})}catch(e:any){error.value=e.message}finally{saving.value=false}}
async function next(){if(!currentAnswer.value.length||saving.value)return;if(index.value<total.value-1){index.value++}else{saving.value=true;error.value='';try{await post(`/tests/sessions/${session.value.id}/complete`,{});localStorage.removeItem('bst-active-session');router.push(`/results/${session.value.id}`)}catch(e:any){error.value=e.message}finally{saving.value=false}}}
function back(){if(index.value>0)index.value--;else stage.value='intro'}
</script>
<template><div class="test-page"><div class="container" v-if="loading"><div class="loading-card">{{shortText('Загружаем вопросы...','Savollar yuklanmoqda...')}}</div></div><div class="container" v-else-if="!test"><div class="notice error-text" role="alert">{{error}}</div><button class="btn btn-primary" @click="initialize">{{store.lang==='en'?'Try again':shortText('Повторить попытку','Qayta urinish')}}</button></div>
<div class="container" v-else-if="stage==='intro'"><div class="test-intro-head"><span class="eyebrow"><span class="gold-dot"></span>{{shortText('НАЧНИ СВОЁ ИССЛЕДОВАНИЕ','O‘ZINGNI KASHF ET')}}</span><h1>{{shortText('Давай найдём твой', 'Kel, senga mos')}} <span class="gold-highlight">{{shortText('путь.','yo‘lni topamiz.')}}</span></h1><p>{{shortText('Для начала расскажи немного о себе. Для начала необходимо войти по подтверждённому номеру телефона.','Avval o‘zing haqingda bir oz ayt. Testdan oldin telefon raqami orqali ro‘yxatdan o‘tish kerak.')}}</p></div><div v-if="telegramNotice" class="bst-telegram-notice" role="status"><ShieldCheck :size="20"/><p>{{telegramNotice}}</p></div><div v-if="telegramError" class="bst-telegram-notice" role="alert"><ShieldCheck :size="20"/><p>{{telegramError}}</p></div><div class="intro-shell"><div class="intro-main"><h2>{{store.lang==='en'?'What grade are you in now?':shortText('В каком классе ты сейчас учишься?','Hozir qaysi sinfda öqiysan?')}}</h2><div class="grade-options" role="group" :aria-label="store.lang==='en'?'Current school grade':shortText('Твой класс','Sening sinfing')"><button v-for="g in grades" :key="g" type="button" class="grade-option" :class="{selected:grade===g}" :aria-pressed="grade===g" @click="grade=g"><strong>{{g}}</strong><small>{{store.lang==='en'?'Grade':shortText('класс','sinf')}}</small><Check v-if="grade===g" :size="16" class="grade-option-check"/></button></div><p class="grade-help">{{grade<=8?(store.lang==='en'?'You can explore interests now; admission to college or university is a future step.':shortText('Ты можешь изучать свои интересы уже сейчас. Поступление в техникум или вуз — следующий этап после школы.','Qiziqişlaringni hozirdanoq örganişing mumkin. Texnikum yoki universitetga kiriş maktabdan keyingi bosqiçda böladi.')):grade===9?(store.lang==='en'?'Explore programs available after grade 9.':shortText('Посмотри варианты обучения после 9-го класса.','9-sinfdan keyingi ta’lim yönalişlari bilan taniş.')):(store.lang==='en'?'Explore study options for after grade 11.':shortText('Посмотри варианты для продолжения обучения после 11-го класса.','11-sinfdan keyingi ta’lim imkoniyatlari bilan taniş.'))}}</p><div v-if="!telegramConnected" class="intro-fields"><label>{{shortText('Как тебя называть? (необязательно)','Senga qanday murojaat qilaylik? (ixtiyoriy)')}}<input v-model="nickname" maxlength="60" :placeholder="shortText('Имя или псевдоним','Ism yoki taxallus')"/></label><label>{{shortText('В каком городе хочешь учиться?','Qaysi shaharda o‘qimoqchisan?')}}<select v-model="city"><option value="Buxoro">{{cityLabel('Buxoro',store.lang)}}</option><option value="Toshkent">{{cityLabel('Toshkent',store.lang)}}</option><option value="Samarqand">{{cityLabel('Samarqand',store.lang)}}</option><option value="Navoiy">{{cityLabel('Navoiy',store.lang)}}</option><option value="">{{shortText('Любой город','Istalgan shahar')}}</option></select></label><label class="checkbox-line"><input v-model="move" type="checkbox"/>{{shortText('Готов(а) рассмотреть другой город','Boshqa shaharda o‘qishga tayyorman')}}</label><label>{{shortText('Предпочтительный формат обучения','Afzal o‘qish shakli')}}<select v-model="mode"><option value="any">{{shortText('Любой','Farqi yo‘q')}}</option><option value="day">{{shortText('Дневной','Kunduzgi')}}</option></select></label></div><p v-if="error" class="error-text">{{error}}</p><button class="btn btn-primary btn-xl full" :disabled="saving" @click="start">{{saving?'...':shortText('Начать тест','Testni boshlash')}} <ArrowRight :size="19"/></button><p class="privacy-note"><ShieldCheck :size="16"/>{{shortText('Для прохождения теста нужен подтверждённый номер телефона.','Testni boshlash uchun telefon raqamini tasdiqlash kerak.')}}</p></div><aside class="intro-aside"><div class="aside-illustration"><div class="aside-orbit"><Compass :size="60" :stroke-width="1.2"/></div><div class="little-orb a"><BrainCircuit :size="25"/></div><div class="little-orb b"><BookOpen :size="25"/></div></div><h3>{{shortText('Что тебя ждёт?','Seni nima kutmoqda?')}}</h3><p>{{shortText('15 вопросов в 5 тематических блоках. В конце — личный профиль интересов и рекомендации.','5 ta bölim, 15 ta savol. Yakunda qiziqişlaring profili va tavsiyalarni olasan.')}}</p><div class="aside-tags"><span>✓ {{shortText('Без оценок','Baholarsiz')}}</span><span>✓ {{shortText('Свой темп','O‘z tezligingda')}}</span><span>✓ {{store.lang==='uz'?'Özbek tilida':store.lang==='en'?'In English':'На русском'}}</span></div></aside></div></div>
<div class="container" v-else><div class="quiz-layout"><aside class="quiz-sidebar"><RouterLink to="/" class="quiz-brand"><img src="/bst-logo.jpg" alt="BST"/> BST Navigator</RouterLink><div class="quiz-sidebar-title">{{shortText('Твоё исследование','Sening tadqiqoting')}}</div><div class="quiz-stage" v-for="(step,i) in steps" :key="step" :class="{active:question.section===step,finished:steps.indexOf(question.section)>i}"><span class="quiz-stage-mark"><Check v-if="steps.indexOf(question.section)>i" :size="14"/>{{steps.indexOf(question.section)>i?'':`0${i+1}`}}</span><span>{{sectionLabel(step,store.lang)}}</span></div><div class="quiz-sidebar-note"><Lightbulb :size="20"/><p>{{shortText('Отвечай так, как чувствуешь. Здесь нет правильных и неправильных карьерных предпочтений.','O‘zing qanday his qilsang, shunday javob ber. Afzalliklarda to‘g‘ri yoki noto‘g‘ri javob yo‘q.')}}</p></div></aside><div class="quiz-main"><div class="quiz-topline"><button class="back-link" @click="back"><ArrowLeft :size="17"/>{{shortText('Назад','Orqaga')}}</button><span><Save :size="15"/> {{saving?shortText('Сохраняем...','Saqlanmoqda...'):shortText('Ответы сохраняются','Javoblar saqlanadi')}}</span></div><div class="quiz-progress-label"><span>{{sectionTitle}}</span><strong>{{String(index+1).padStart(2,'0')}} <em>/ {{total}}</em></strong></div><div class="progress-track"><div :style="{width:pct+'%'}"></div></div><div class="quiz-question"><div class="question-type"><span class="question-type-dot"></span>{{shortText('ВОПРОС', 'SAVOL')}} {{index+1}}</div><h1>{{questionPrompt(question,store.lang)}}</h1><p>{{shortText('Выбери вариант, который ближе всего тебе.','Özingga eng yaqin javobni tanla.')}}</p><div class="option-list"><button v-for="(option,i) in questionOptions" :key="option.id" class="option-card" :class="{chosen:currentAnswer.includes(option.id)}" @click="choose(option.id)"><span class="option-letter">{{String.fromCharCode(65+i)}}</span><span>{{questionOption(question,option,i,store.lang)}}</span><span class="option-radio"><Check v-if="currentAnswer.includes(option.id)" :size="15"/></span></button></div></div><div class="quiz-next"><span>{{answered}} / {{total}} {{shortText('ответов','javob')}}</span><button class="btn btn-primary btn-xl" :disabled="!currentAnswer.length||saving" @click="next">{{index===total-1?shortText('Посмотреть результат','Natijani ko‘rish'):shortText('Продолжить','Davom etish')}} <ArrowRight :size="18"/></button></div><p v-if="error" class="error-text">{{error}}</p></div></div></div></div></template>
