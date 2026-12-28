<script setup lang="ts">
import {ref,computed,onMounted} from 'vue'
import {useRouter} from 'vue-router'
import {useApp} from '../stores/app'
import {isPlausibleNickname,normalizePersonName} from '../../../../shared/person-name'
import {api,post,put,ApiError} from '../lib/api'
import {questionPrompt,questionOption,sectionLabel} from '../lib/i18n'
import {ArrowLeft,ArrowRight,ArrowUpRight,GraduationCap,School,BookOpen,BrainCircuit,Compass,Check,Save,Lightbulb,RotateCcw,ShieldCheck} from 'lucide-vue-next'
const store=useApp(),router=useRouter()
const stage=ref<'intro'|'quiz'>('intro'),test=ref<any>(null),session=ref<any>(null),index=ref(0),saving=ref(false),error=ref(''),loading=ref(true)
const grades=[5,6,7,8,9,10,11]
const grade=ref<number>(9),nickname=ref(''),nicknameTouched=ref(false),mode=ref('day'),selected=ref<Record<string,string[]>>({})
function onNicknameInput(event:Event){
 const input=event.target as HTMLInputElement
 // Allow Unicode names including Cyrillic, Latin, Uzbek apostrophes, hyphens and spaces.
 const clean=input.value.replace(/[^\p{L}\p{M} '’ʻʼ‘-]/gu,'').slice(0,80)
 nickname.value=clean
 nicknameTouched.value=true
 input.value=clean
}
function onNicknameBlur(){nicknameTouched.value=true;nickname.value=normalizePersonName(nickname.value)}
const question=computed(()=>test.value?.questions?.[index.value])
const total=computed(()=>test.value?.questions?.length||15)
const answered=computed(()=>Object.values(selected.value).filter(a=>a?.length>0).length)
const currentAnswer=computed(()=>question.value?selected.value[question.value.id]||[]:[])
const pct=computed(()=>Math.round(answered.value/Math.max(1,total.value)*100))
const steps=['interests','skills','scenarios','preferences','plans']
const titles:Record<string,{ru:string,uz:string}>={interests:{ru:'Ваши интересы',uz:'Qiziqishlaring'},skills:{ru:'Ваши способности',uz:'Qobiliyatlaring'},scenarios:{ru:'Реальные ситуации',uz:'Hayotiy vaziyatlar'},preferences:{ru:'Предпочтения',uz:'Afzalliklaring'},plans:{ru:'Планы на будущее',uz:'Kelajak rejalaringiz'}}
const shortText=(ru:string,uz:string)=>store.label(ru,uz)
const nicknameError=computed(()=>{
 const name=normalizePersonName(nickname.value)
 if(!name)return store.lang==='ru'?'Введите имя (обязательно).':store.lang==='en'?'Please enter your first name (required).':'Ismingizni kiriting (majburiy).'
 if(!isPlausibleNickname(name))return store.lang==='ru'?'Укажите настоящее имя и при желании фамилию в любом порядке (например, Иван Иванов или Иванов Иван).':store.lang==='en'?'Enter your real first name and optional surname in either order.':'Haqiqiy ismingizni va istasangiz familiyangizni istalgan tartibda kiriting.'
 return ''
})
const sectionTitle=computed(()=>sectionLabel(question.value?.section||'interests',store.lang))
async function initialize(retry=false){
 loading.value=true
 error.value=''
 try{
  if(retry)await store.checkAuth()
  if(store.authError){error.value=store.authError;return}
  if(!store.user || store.user.role!=='student'){
   localStorage.removeItem('bst-active-session')
   await router.replace({path:'/login',query:{redirect:'/test'}})
   return
  }
  const id=localStorage.getItem('bst-active-session')
  if(id){
   try{
    const {session:active}=await api(`/tests/sessions/${encodeURIComponent(id)}`)
    if(active.completedAt){
     localStorage.removeItem('bst-active-session')
     await router.replace('/results/'+active.id)
     return
    }
    const version=await api(`/tests/versions/${active.testVersionId}`)
    const answers=Object.fromEntries(active.answers.map((a:any)=>[a.questionId,JSON.parse(a.selectedIdsJson)]))
    session.value=active
    grade.value=active.grade
    nickname.value=active.nickname||''
    mode.value=active.preferredMode
    selected.value=answers
    const first=version.questions.findIndex((q:any)=>!answers[q.id]?.length)
    index.value=first===-1?version.questions.length-1:first
    test.value=version
    stage.value='quiz'
    return
   }catch(e){
    if(!(e instanceof ApiError)||e.status!==404)throw e
    localStorage.removeItem('bst-active-session')
   }
  }
  test.value=await api('/tests/current')
  nickname.value=store.user.profile?.nickname||''
 }catch(e:any){
  if(e instanceof ApiError&&e.status===401){
   store.user=null
   localStorage.removeItem('bst-active-session')
   await router.replace({path:'/login',query:{redirect:'/test'}})
  }else error.value=e.message
 }finally{loading.value=false}
}
onMounted(()=>initialize())
async function start(){nickname.value=normalizePersonName(nickname.value);nicknameTouched.value=true;if(!isPlausibleNickname(nickname.value)){error.value=shortText('Введите имя и фамилию в любом порядке либо только имя. Поле обязательно.','Ism va familiyani istalgan tartibda yoki faqat ismingizni kiriting. Maydon majburiy.');return}if(!store.user){await router.push({path:'/login',query:{redirect:'/test'}});return}saving.value=true;error.value='';try{const response:any=await post('/tests/sessions',{grade:grade.value,nickname:nickname.value,city:'Buxoro',language:store.lang==='ru'?'ru':'uz',willingToMove:false,preferredMode:mode.value});session.value=response.session;localStorage.setItem('bst-active-session',session.value.id);selected.value={};index.value=0;stage.value='quiz'}catch(e:any){error.value=e.message}finally{saving.value=false}}
async function choose(id:string){
 if(saving.value||!question.value)return
 const q=question.value
 const list=q.kind==='multi'?(currentAnswer.value.includes(id)?currentAnswer.value.filter((v:string)=>v!==id):[...currentAnswer.value,id]):[id]
 if(!list.length)return
 saving.value=true
 error.value=''
 try{
  await put(`/tests/sessions/${session.value.id}/answers`,{questionId:q.id,selectedIds:list})
  selected.value={...selected.value,[q.id]:list}
 }catch(e:any){error.value=e.message}
 finally{saving.value=false}
}
async function next(){if(!currentAnswer.value.length||saving.value)return;if(index.value<total.value-1){index.value++}else{saving.value=true;error.value='';try{await post(`/tests/sessions/${session.value.id}/complete`,{});localStorage.removeItem('bst-active-session');await router.push(`/results/${session.value.id}`)}catch(e:any){
 try{
  const result=await api(`/tests/sessions/${session.value.id}`)
  if(result.session.completedAt){
   localStorage.removeItem('bst-active-session')
   await router.replace('/results/'+session.value.id)
   return
  }
 }catch{/* Keep the local session reference for retry. */}
 error.value=e.message
}finally{saving.value=false}}}
function back(){
 if(saving.value)return
 if(index.value>0)index.value--
 else void router.push('/dashboard')
}
</script>
<template><div class="test-page"><div class="container" v-if="loading"><div class="loading-card">{{shortText('Загружаем вопросы...','Savollar yuklanmoqda...')}}</div></div><div class="container" v-else-if="!test"><div class="notice error-text" role="alert">{{error}}</div><button class="btn btn-primary" @click="initialize(true)">{{store.lang==='ru'?'Повторить':store.lang==='en'?'Retry':'Qayta urinish'}}</button></div>
<div class="container" v-else-if="stage==='intro'"><div class="test-intro-head"><h1>{{shortText('Давайте найдём Ваш', 'Keling, Sizga mos')}} <span class="gold-highlight">{{shortText('путь.','yo‘lni topamiz.')}}</span></h1><p>{{shortText('Для начала расскажите немного о себе. Перед тестом необходимо войти по подтверждённому номеру телефона.','Avval o‘zingiz haqingda bir oz ayt. Testdan oldin telefon raqami orqali ro‘yxatdan o‘tish kerak.')}}</p></div><div class="intro-shell"><div class="intro-main"><h2>{{store.lang==='en'?'What grade are you in now?':shortText('В каком классе Вы сейчас учитесь?','Hozir qaysi sinfda o‘qiysiz?')}}</h2><div class="grade-options" role="group" :aria-label="store.lang==='en'?'Current school grade':shortText('Ваш класс','Sizning sinfingiz')"><button v-for="g in grades" :key="g" type="button" class="grade-option" :class="{selected:grade===g}" :aria-pressed="grade===g" @click="grade=g"><strong>{{g}}</strong><small>{{store.lang==='en'?'Grade':shortText('класс','sinf')}}</small><Check v-if="grade===g" :size="16" class="grade-option-check"/></button></div><p class="grade-help">{{grade<=8?(store.lang==='en'?'You can explore interests now; admission to college or university is a future step.':shortText('Вы можете изучать свои интересы уже сейчас. Поступление в техникум или вуз — следующий этап после школы.','Qiziqishlaringizni hozirdanoq o‘rganishingiz mumkin. Texnikum yoki universitetga kiriş maktabdan keyingi bosqiçda böladi.')):grade===9?(store.lang==='en'?'Explore programs available after grade 9.':shortText('Посмотрите варианты обучения после 9-го класса.','9-sinfdan keyingi ta’lim yönalişlari bilan taniş.')):(store.lang==='en'?'Explore study options for after grade 11.':shortText('Посмотрите варианты для продолжения обучения после 11-го класса.','11-sinfdan keyingi ta’lim imkoniyatlari bilan taniş.'))}}</p><div class="intro-fields"><label>{{shortText('Ваше имя (фамилия необязательна)','Ismingiz (familiya ixtiyoriy)')}}<input :value="nickname" @input="onNicknameInput" @blur="onNicknameBlur" autocomplete="name" required maxlength="80" :aria-invalid="Boolean(nicknameError)"/><small v-if="nicknameTouched && nicknameError" class="error-text" role="alert">{{nicknameError}}</small></label><label>{{shortText('Предпочтительный формат обучения','Afzal o‘qish shakli')}}<select v-model="mode"><option value="day">{{shortText('Дневной','Kunduzgi')}}</option><option value="dual">{{store.lang==='en'?'Dual (work and study)':shortText('Дуальное обучение (Dual)','Dual ta’lim')}}</option></select></label></div><p v-if="error" class="error-text" role="alert">{{error}}</p><button class="btn btn-primary btn-xl full" :disabled="saving || Boolean(nicknameError)" @click="start">{{saving?'...':shortText('Начать тест','Testni boshlash')}} <ArrowRight :size="19"/></button><p class="privacy-note"><ShieldCheck :size="16"/>{{shortText('Для прохождения теста нужен подтверждённый номер телефона.','Testni boshlash uchun telefon raqamini tasdiqlash kerak.')}}</p></div><aside class="intro-aside"><div class="aside-illustration"><div class="aside-orbit"><Compass :size="60" :stroke-width="1.2"/></div><div class="little-orb a"><BrainCircuit :size="25"/></div><div class="little-orb b"><BookOpen :size="25"/></div></div><h3>{{shortText('Что Вас ждёт?','Sizni nima kutmoqda?')}}</h3><p>{{shortText('15 вопросов в 5 тематических блоках. В конце — личный профиль интересов и рекомендации.','5 ta bo’lim, 15 ta savol. Yakunda qiziqishlaringiz profili va tavsiyalarni olasiz.')}}</p><div class="aside-tags"><span>✓ {{shortText('Без оценок','Baholarsiz')}}</span><span>✓ {{shortText('Свой темп','O‘z tezligingda')}}</span><span>✓ {{store.lang==='uz'?'Özbek tilida':store.lang==='en'?'In English':'На русском'}}</span></div></aside></div></div>
<div class="container" v-else><div class="quiz-layout"><aside class="quiz-sidebar"><RouterLink to="/" class="quiz-brand"><img src="/bst-logo.jpg" alt="BST"/> BST YURT RAVNAQI</RouterLink><div class="quiz-sidebar-title">{{shortText('Ваше исследование','Sizning tadqiqotingiz')}}</div><div class="quiz-stage" v-for="(step,i) in steps" :key="step" :class="{active:question.section===step,finished:steps.indexOf(question.section)>i}"><span class="quiz-stage-mark"><Check v-if="steps.indexOf(question.section)>i" :size="14"/>{{steps.indexOf(question.section)>i?'':`0${i+1}`}}</span><span>{{sectionLabel(step,store.lang)}}</span></div><div class="quiz-sidebar-note"><Lightbulb :size="20"/><p>{{shortText('Отвечайте так, как чувствуете. Здесь нет правильных и неправильных карьерных предпочтений.','O‘zingizni qanday his qilsangiz, shunday javob bering. Afzalliklarda to‘g‘ri yoki noto‘g‘ri javob yo‘q.')}}</p></div></aside><div class="quiz-main"><div class="quiz-topline"><button class="back-link" @click="back"><ArrowLeft :size="17"/>{{shortText('Назад','Orqaga')}}</button><span><Save :size="15"/> {{saving?shortText('Сохраняем...','Saqlanmoqda...'):shortText('Ответы сохраняются','Javoblar saqlanadi')}}</span></div><div class="quiz-progress-label"><span>{{sectionTitle}}</span><strong>{{String(index+1).padStart(2,'0')}} <em>/ {{total}}</em></strong></div><div class="progress-track"><div :style="{width:pct+'%'}"></div></div><div class="quiz-question"><div class="question-type"><span class="question-type-dot"></span>{{shortText('ВОПРОС', 'SAVOL')}} {{index+1}}</div><h1>{{questionPrompt(question,store.lang)}}</h1><p>{{shortText('Выберите вариант, который ближе всего Вам.','O‘zingizga eng yaqin javobni tanlang.')}}</p><div class="option-list"><button v-for="(option,i) in question.options" :key="option.id" class="option-card" :disabled="saving" :class="{chosen:currentAnswer.includes(option.id)}" @click="choose(option.id)"><span class="option-letter">{{String.fromCharCode(65+Number(i))}}</span><span>{{questionOption(question,option,Number(i),store.lang)}}</span><span class="option-radio"><Check v-if="currentAnswer.includes(option.id)" :size="15"/></span></button></div></div><div class="quiz-next"><span>{{answered}} / {{total}} {{shortText('ответов','javob')}}</span><button class="btn btn-primary btn-xl" :disabled="!currentAnswer.length||saving" @click="next">{{index===total-1?shortText('Посмотреть результат','Natijani ko‘rish'):shortText('Продолжить','Davom etish')}} <ArrowRight :size="18"/></button></div><p v-if="error" class="error-text" role="alert">{{error}}</p></div></div></div></div></template>
