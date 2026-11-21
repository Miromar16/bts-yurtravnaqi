<script setup lang="ts">
import {computed,ref} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useApp} from '../stores/app'
import RouteScene3D from '../components/RouteScene3D.vue'
import {post} from '../lib/api'
import {modernUz} from '../lib/uz'
import {Phone,ArrowRight,ShieldCheck,ArrowLeft,KeyRound,RefreshCcw} from 'lucide-vue-next'
const store=useApp(),router=useRouter(),route=useRoute()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const digits=ref(''),code=ref(''),requestId=ref(''),error=ref(''),working=ref(false)
const normalizedDigits=computed(()=>digits.value.replace(/\D/g,'').slice(0,9))
function onPhoneInput(event:Event){
 const entered=(event.target as HTMLInputElement).value.replace(/\D/g,'')
 digits.value=(entered.startsWith('998')&&entered.length>9?entered.slice(3):entered).slice(0,9)
}
const fullPhone=computed(()=>'+998'+normalizedDigits.value)
const codeSent=computed(()=>!!requestId.value)
function changePhone(){requestId.value='';code.value='';error.value=''}
async function submit(){
 error.value=''
 if(normalizedDigits.value.length!==9){error.value=t('Введи 9 цифр номера телефона','Telefon raqamini 9 ta raqam bilan kiriting','Enter a 9-digit phone number');return}
 working.value=true
 try{
  if(!codeSent.value){
   const response:any=await post('/auth/phone/request',{phone:fullPhone.value})
   requestId.value=response.requestId
  }else{
   if(!/^\d{6}$/.test(code.value)){error.value=t('Введи шестизначный код','6 xonali kodni kiriting','Enter the 6-digit code');return}
   const {user}:any=await post('/auth/phone/verify',{requestId:requestId.value,code:code.value})
   store.user=user
   if(['admin','consultant'].includes(user.role) && import.meta.env.VITE_ADMIN_URL)window.location.assign(import.meta.env.VITE_ADMIN_URL)
   else {
    const wanted=typeof route.query.redirect==='string'?route.query.redirect:''
    await router.replace(wanted.startsWith('/')&&!wanted.startsWith('//')?wanted:'/dashboard')
   }
  }
 }catch(e:any){error.value=String(e?.message||'').includes('Telegram botida /start')?t('Сначала открой BST Navigator в Telegram, нажми /start и отправь свой контакт.','Avval BST Navigator botiga kiring, /start ni bosing va o‘z kontaktingizni yuboring.','First open BST Navigator in Telegram, press /start, and share your own contact.'):e.message}finally{working.value=false}
}
function restart(){requestId.value='';code.value='';error.value=''}
</script>
<template>
<section class="auth-page"><div class="container auth-grid">
 <div class="auth-story"><RouteScene3D/><div class="eyebrow light">BST NAVIGATOR</div>
  <h1>{{t('Твои результаты','Natijalaring','Your results')}} <span>{{t('всегда под рукой.','sen bilan qoladi.','stay with you.')}}</span></h1>
  <p>{{t('Сохраняй направления, возвращайся к результатам и планируй обучение.','Yönalişlarni saqla, natijalaringni kör va ta’lim yölingni rejalaştir.','Save programs, revisit your results and plan your education.')}}</p>
  <div class="auth-story-brand"><img src="/bst-logo.jpg" alt="BST"/> Buxoro Soliq Texnikumi</div>
 </div>
 <div class="auth-form-panel">
  <RouterLink to="/" class="back-link"><ArrowLeft :size="16"/>{{t('На главную','Boş sahifaga qaytiş','Back to home')}}</RouterLink>
  <span class="eyebrow"><span class="gold-dot"></span>{{t('ВХОД ПО ТЕЛЕФОНУ','TELEFON ORQALI KIRIŞ','PHONE SIGN-IN')}}</span>
  <h2>{{codeSent?t('Подтверди номер','Raqamni tasdiqla','Verify your number'):t('Регистрация и вход','Ro‘yxatdan o‘tish va kirish','Register or sign in')}}</h2>
  <p class="muted">{{codeSent?t('Если номер подтверждён через бота BST Navigator, код придёт в Telegram. Иначе сначала отправь свой контакт боту.','Raqam botda tasdiqlangan bo‘lsa, kod Telegramga keladi. Aks holda avval botga kontaktingizni yuboring.','If this number is verified with the bot, a code will arrive in Telegram. Otherwise, share your contact with the bot first.'):t('Введи номер, который ты подтвердил через Telegram-бот BST Navigator. Если ещё не регистрировался, сначала отправь свой контакт боту.','BST Navigator Telegram botiga yuborgan telefon raqamingizni kiriting. Yangi bo‘lsangiz, avval botga kontaktingizni yuboring.','Enter the phone number verified with the BST Navigator Telegram bot. New users must share their contact with the bot first.')}}</p>
  <form @submit.prevent="submit" class="form-stack">
   <label>{{t('Номер телефона','Telefon raqami','Phone number')}}
    <span class="auth-phone-field"><span class="auth-phone-prefix"><Phone :size="17"/> +998</span>
     <input :value="digits" @input="onPhoneInput" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="90 123 45 67" maxlength="16" :disabled="codeSent" required :aria-label="t('9 цифр телефона','Telefonning 9 ta raqami','9-digit phone number')"/>
    </span>
   </label>
   <button v-if="codeSent" type="button" class="auth-edit-phone" @click="changePhone">{{t('Изменить номер','Raqamni özgartir','Change number')}}</button>
   <label v-if="codeSent">{{t('Шестизначный код','6 xonali kod','6-digit verification code')}}
    <span class="field-icon"><KeyRound :size="19"/><input v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required class="auth-otp-input"/></span>
   </label>
   <p v-if="codeSent" class="auth-demo-hint"><ShieldCheck :size="18"/>{{t('Код придёт от бота BST Navigator в Telegram. Если ты ещё не пользовался ботом, открой его, нажми /start и отправь свой контакт.','Kod BST Navigator Telegram botidan keladi. Avval botda /start tugmasini bosing va o‘z kontaktingizni yuboring.','The BST Navigator bot will message your code in Telegram. First start the bot and share your own contact.')}}</p>
   <p v-if="error" class="error-text" role="alert">{{error}}</p>
   <button class="btn btn-primary btn-xl full" :disabled="working||normalizedDigits.length!==9">{{working?t('Проверяем…','Tekşirilmoqda…','Checking…'):codeSent?t('Подтвердить и войти','Tasdiqlaş va kiriş','Verify and sign in'):t('Получить код','Kod oliş','Get code')}} <ArrowRight :size="18"/></button>
  </form>
  <button v-if="codeSent" type="button" class="auth-switch auth-resend" @click="restart"><RefreshCcw :size="15"/> {{t('Запросить новый код','Yangi kod söraş','Request a new code')}}</button>
  <p class="privacy-note"><ShieldCheck :size="18"/>{{t('Для входа нужно подтвердить номер телефона.','Kiriş uçun telefon raqamini tasdiqlaş kerak.','A verified phone number is required to sign in.')}}</p>
 </div>
</div></section>
</template>
