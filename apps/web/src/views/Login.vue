<script setup lang="ts">
import {computed,ref} from 'vue'
import {useRouter} from 'vue-router'
import {useApp} from '../stores/app'
import RouteScene3D from '../components/RouteScene3D.vue'
import {post} from '../lib/api'
import {modernUz} from '../lib/uz'
import {Phone,ArrowRight,ShieldCheck,ArrowLeft,KeyRound,RefreshCcw} from 'lucide-vue-next'
const store=useApp(),router=useRouter()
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
   else router.push('/dashboard')
  }
 }catch(e:any){error.value=e.message}finally{working.value=false}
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
  <h2>{{codeSent?t('Подтверди номер','Raqamni tasdiqla','Verify your number'):t('Войди в личный кабинет','Şaxsiy kabinetga kir','Sign in to your dashboard')}}</h2>
  <p class="muted">{{codeSent?t('Код подтверждения создан для указанного номера.','Telefon raqaming uçun tasdiqlaş kodi yaratildi.','A verification code was created for your phone.'):t('Email и пароль не нужны. Только номер телефона.','Email va parol kerak emas. Faqat telefon raqami.','No email or password required. Just your phone number.')}}</p>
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
   <p v-if="codeSent" class="auth-demo-hint"><ShieldCheck :size="18"/>{{t('Локальная версия: код появляется в терминале backend с пометкой','Lokal versiya: kod backend terminalida quyidagi belgi bilan körsatiladi','Local version: the code appears in the backend terminal under')}} <strong>[BST LOCAL OTP]</strong>. {{t('Перед публикацией потребуется SMS-сервис.','Ommaviy işga tuşirişdan oldin SMS xizmati kerak.','SMS delivery is required before public launch.')}}</p>
   <p v-if="error" class="error-text" role="alert">{{error}}</p>
   <button class="btn btn-primary btn-xl full" :disabled="working||normalizedDigits.length!==9">{{working?t('Проверяем…','Tekşirilmoqda…','Checking…'):codeSent?t('Подтвердить и войти','Tasdiqlaş va kiriş','Verify and sign in'):t('Получить код','Kod oliş','Get code')}} <ArrowRight :size="18"/></button>
  </form>
  <button v-if="codeSent" type="button" class="auth-switch auth-resend" @click="restart"><RefreshCcw :size="15"/> {{t('Запросить новый код','Yangi kod söraş','Request a new code')}}</button>
  <p class="privacy-note"><ShieldCheck :size="18"/>{{t('Для входа нужно подтвердить номер телефона.','Kiriş uçun telefon raqamini tasdiqlaş kerak.','A verified phone number is required to sign in.')}}</p>
 </div>
</div></section>
</template>
