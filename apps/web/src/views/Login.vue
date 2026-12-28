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
const localDemo=import.meta.env.DEV
const digits=ref(''),code=ref(''),requestId=ref(''),error=ref(''),working=ref(false)
const demoCode=ref('')
const normalizedDigits=computed(()=>digits.value.replace(/\D/g,'').slice(0,9))
function onPhoneInput(event:Event){
 const entered=(event.target as HTMLInputElement).value.replace(/\D/g,'')
 digits.value=(entered.startsWith('998')&&entered.length>9?entered.slice(3):entered).slice(0,9)
}
const fullPhone=computed(()=>'+998'+normalizedDigits.value)
const codeSent=computed(()=>!!requestId.value)
function changePhone(){demoCode.value='';requestId.value='';code.value='';error.value=''}
async function submit(){
 if(working.value)return
 error.value=''
 if(normalizedDigits.value.length!==9){error.value=t('Введите 9 цифр номера телефона','Telefon raqamini 9 ta raqam bilan kiriting','Enter a 9-digit phone number');return}
 working.value=true
 try{
  if(!codeSent.value){
   const response:any=await post('/auth/phone/request',{phone:fullPhone.value})
   requestId.value=response.requestId
   demoCode.value=response.delivery==='local-development'?response.developmentCode:''
  }else{
   if(!/^\d{6}$/.test(code.value)){error.value=t('Введите шестизначный код','6 xonali kodni kiriting','Enter the 6-digit code');return}
   const {user}:any=await post('/auth/phone/verify',{requestId:requestId.value,code:code.value})
   store.user=user
   if(['admin','consultant'].includes(user.role) && import.meta.env.VITE_ADMIN_URL)window.location.assign(import.meta.env.VITE_ADMIN_URL)
   else {
    const wanted=typeof route.query.redirect==='string'?route.query.redirect:''
    await router.replace(wanted.startsWith('/')&&!wanted.startsWith('//')?wanted:'/dashboard')
   }
  }
 }catch(e:any){error.value=String(e?.message||'').includes('Telegram botida /start')?t('Сначала откройте BST YURT RAVNAQI в Telegram, нажмите /start и отправьте свой контакт.','Avval BST YURT RAVNAQI botiga kiring, /start ni bosing va o‘z kontaktingizni yuboring.','First open BST YURT RAVNAQI in Telegram, press /start, and share your own contact.'):e.message}finally{working.value=false}
}
function restart(){changePhone()}
</script>
<template>
<section class="auth-page"><div class="container auth-grid">
 <div class="auth-story"><RouteScene3D/>
  <h1>{{t('Ваши результаты','Natijalaring','Your results')}} <span>{{t('всегда под рукой.','Siz bilan qoladi.','stay with you.')}}</span></h1>
  <p>{{t('Сохраняйте направления, возвращайтесь к результатам и планируйте обучение.','Yo‘nalishlarni saqlang, natijalaringizni ko‘ring va ta’lim yo‘lingizni rejalashtiring.','Save programs, revisit your results and plan your education.')}}</p>
  <div class="auth-story-brand"><img src="/bst-logo.jpg" alt="BST"/> Buxoro Soliq Texnikumi</div>
 </div>
 <div class="auth-form-panel">
  <RouterLink to="/" class="back-link"><ArrowLeft :size="16"/>{{t('На главную','Boş sahifaga qaytiş','Back to home')}}</RouterLink>
  
  <h2>{{codeSent?t('Подтверди номер','Raqamni tasdiqla','Verify your number'):t('Регистрация и вход','Ro‘yxatdan o‘tish va kirish','Register or sign in')}}</h2>
  <p class="muted">{{demoCode?t('Локальный режим. Введите код ниже.','Mahalliy rejim. Quyidagi kodni kiriting.','Local mode. Enter the code below.'):codeSent?t('Если номер привязан к боту BST YURT RAVNAQI, проверьте сообщения в Telegram.','Raqam BST YURT RAVNAQI botiga ulangan bo‘lsa, Telegram xabarlarini tekshiring.','If your number is linked to BST YURT RAVNAQI, check Telegram for your code.'):t('Введите номер, который Вы подтвердили через Telegram-бот BST YURT RAVNAQI. Если Вы ещё не регистрировались, сначала отправьте свой контакт боту.','BST YURT RAVNAQI Telegram botiga yuborgan telefon raqamingizni kiriting. Yangi bo‘lsangiz, avval botga kontaktingizni yuboring.','Enter the phone number verified with the BST YURT RAVNAQI Telegram bot. New users must share their contact with the bot first.')}}</p>
  <p v-if="localDemo&&!codeSent" class="auth-demo-hint">{{t('При включённом локальном режиме код появится на странице. Используйте вымышленный номер.','Mahalliy rejim yoqilgan bo‘lsa, kod sahifada chiqadi. Sinov raqamini kiriting.','In local demo mode your code appears here. Use a fictitious number.')}}</p>
  <form @submit.prevent="submit" class="form-stack">
   <label>{{t('Номер телефона','Telefon raqami','Phone number')}}
    <span class="auth-phone-field"><span class="auth-phone-prefix"><Phone :size="17"/> +998</span>
     <input :value="digits" @input="onPhoneInput" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="90 123 45 67" maxlength="16" :disabled="codeSent" required :aria-label="t('9 цифр телефона','Telefonning 9 ta raqami','9-digit phone number')"/>
    </span>
   </label>
   <button v-if="codeSent" type="button" :disabled="working" class="auth-edit-phone" @click="changePhone">{{t('Изменить номер','Raqamni özgartir','Change number')}}</button>
   <label v-if="codeSent">{{t('Шестизначный код','6 xonali kod','6-digit verification code')}}
    <span class="field-icon"><KeyRound :size="19"/><input v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required class="auth-otp-input"/></span>
   </label>
   <p v-if="demoCode" class="auth-demo-hint" role="status">{{t('Локальный код','Mahalliy kod','Local code')}} <strong>{{demoCode}}</strong></p>
   <p v-else-if="codeSent" class="auth-demo-hint"><ShieldCheck :size="18"/>{{t('Код придёт от бота BST YURT RAVNAQI в Telegram. Если Вы ещё не пользовались ботом, откройте его, нажмите /start и отправьте свой контакт.','Kod BST YURT RAVNAQI Telegram botidan keladi. Avval botda /start tugmasini bosing va o‘z kontaktingizni yuboring.','The BST YURT RAVNAQI bot will message your code in Telegram. First start the bot and share your own contact.')}}</p>
   <p v-if="error" class="error-text" role="alert">{{error}}</p>
   <button class="btn btn-primary btn-xl full" :disabled="working||normalizedDigits.length!==9">{{working?t('Проверяем…','Tekşirilmoqda…','Checking…'):codeSent?t('Подтвердить и войти','Tasdiqlaş va kiriş','Verify and sign in'):t('Получить код','Kod oliş','Get code')}} <ArrowRight :size="18"/></button>
  </form>
  <button v-if="codeSent" type="button" :disabled="working" class="auth-switch auth-resend" @click="restart"><RefreshCcw :size="15"/> {{t('Запросить новый код','Yangi kod söraş','Request a new code')}}</button>
  <p class="privacy-note"><ShieldCheck :size="18"/>{{t('Для входа нужно подтвердить номер телефона.','Kiriş uçun telefon raqamini tasdiqlaş kerak.','A verified phone number is required to sign in.')}}</p>
 </div>
</div></section>
</template>
