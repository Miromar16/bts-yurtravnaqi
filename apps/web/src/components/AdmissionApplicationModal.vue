<script setup lang="ts">
import {computed,reactive,ref} from 'vue'
import {RouterLink} from 'vue-router'
import {X,Send,CheckCircle2,ShieldCheck,GraduationCap} from 'lucide-vue-next'
import {post} from '../lib/api'
import {useApp} from '../stores/app'

const props=defineProps<{programId:string;sessionId:string;direction:string;grade:number}>()
const emit=defineEmits<{close:[];submitted:[id:string]}>()
const store=useApp()
const t=(ru:string,uz:string,en:string)=>store.lang==='ru'?ru:store.lang==='en'?en:uz
const data=reactive({fullName:'',birthDate:'',school:'',schoolStatus:'studying' as 'studying'|'graduated',consent:false})
const saving=ref(false),done=ref(false),error=ref(''),id=ref('')
const fieldErrors=reactive({fullName:'',birthDate:'',school:'',schoolStatus:'',consent:''})
const early=computed(()=>props.grade<9||props.grade===10)
const maxDate=new Date().toISOString().slice(0,10)
async function submit(){
 if(saving.value||!store.user)return
 error.value=''
 for(const key of Object.keys(fieldErrors) as (keyof typeof fieldErrors)[])fieldErrors[key]=''
 if(!data.consent){
  error.value=t('Для отправки заявки необходимо согласие.','Ariza yuborish uchun rozilik kerak.','Consent is required to submit.')
  return
 }
 saving.value=true
 try{
  const result=await post('/admissions',{...data,programId:props.programId,sessionId:props.sessionId})
  id.value=result.id;done.value=true;emit('submitted',result.id)
 }catch(e:any){
  const invalid=e?.fieldErrors as Record<string,string[]>|undefined
  if(invalid&&Object.values(invalid).some(messages=>Array.isArray(messages)&&messages.length)){
   if(invalid.fullName?.length)fieldErrors.fullName=t('Проверь ФИО (не менее 5 символов).','F.I.Sh.ni tekshir (kamida 5 ta belgi).','Check your full name (at least 5 characters).')
   if(invalid.birthDate?.length)fieldErrors.birthDate=t('Укажи дату рождения.','Tug‘ilgan sanani kiriting.','Enter your date of birth.')
   if(invalid.school?.length)fieldErrors.school=t('Укажи номер или название школы. Можно просто 2.','Maktab raqami yoki nomini kiriting. Masalan: 2.','Enter the school number or name, e.g. 2.')
   if(invalid.schoolStatus?.length)fieldErrors.schoolStatus=t('Выбери статус обучения.','O‘qish holatini tanlang.','Select your school status.')
   if(invalid.consent?.length)fieldErrors.consent=t('Для отправки заявки необходимо согласие.','Ariza yuborish uchun rozilik kerak.','Consent is required to submit.')
   error.value=t('Проверь выделенные поля.','Belgilangan maydonlarni tekshiring.','Check the highlighted fields.')
  }else{
   error.value=e.message||t('Не удалось отправить заявку.','Arizani yuborib bo‘lmadi.','Could not submit the application.')
  }
 }finally{saving.value=false}
}
</script>

<template>
  <Teleport to="body">
  <div class="modal-overlay bst-admission-overlay" @click.self="emit('close')">
    <section class="modal-panel bst-admission-modal" role="dialog" aria-modal="true" :aria-label="t('Заявка на обучение','O‘qish uchun ariza','Study application')">
      <button type="button" class="modal-close" @click="emit('close')" :aria-label="t('Закрыть','Yopish','Close')"><X :size="20"/></button>
      <template v-if="done">
        <div class="success-icon"><CheckCircle2 :size="36"/></div>
        <h2>{{t('Заявка отправлена!','Ariza yuborildi!','Application sent!')}}</h2>
        <p class="muted">{{t('Твои данные сохранены. Сотрудник техникума рассмотрит обращение. Это не означает автоматическое зачисление.','Ma’lumotlaring saqlandi. Texnikum xodimi arizani ko‘rib chiqadi. Bu avtomatik qabul degani emas.','Your application was saved. College staff will review it. This does not guarantee admission.')}}</p>
        <p class="bst-admission-telegram-hint">{{t('Если входил(а) через Telegram, бот пришлёт подтверждение, если он не заблокирован.','Agar Telegram orqali kirgan bo‘lsangiz va bot bloklanmagan bo‘lsa, tasdiqlash xabari botda ham keladi.','If you signed in via Telegram, the bot will also send a confirmation unless blocked.')}}</p>
        <small class="bst-admission-id">{{t('Номер заявки','Ariza raqami','Application ID')}}: {{id}}</small>
        <button class="btn btn-primary full" type="button" @click="emit('close')">OK</button>
      </template>
      <template v-else-if="!store.user">
        <ShieldCheck :size="36" class="bst-admission-secure"/>
        <h2>{{t('Подтверди номер телефона','Telefon raqamingni tasdiqla','Verify your phone')}}</h2>
        <p class="muted">{{t('Чтобы отправить заявку, открой тест через Telegram-бот после передачи своего номера или войди по телефону.','Ariza yuborish uchun Telegram botda telefoningni ulashib testni och yoki telefon orqali kir.','To apply, open the test from the Telegram bot after sharing your own phone number, or sign in by phone.')}}</p>
        <RouterLink class="btn btn-primary full" to="/login">{{t('Войти по телефону','Telefon orqali kirish','Phone sign-in')}}</RouterLink>
      </template>
      <template v-else>
        <span class="eyebrow bst-admission-eyebrow"><GraduationCap :size="16"/> {{t('ЗАЯВКА ПОСЛЕ ТЕСТА','TESTDAN KEYINGI ARIZA','POST-TEST APPLICATION')}}</span>
        <h2>{{t('Подать заявку','Ariza yuborish','Submit application')}}</h2>
        <p class="bst-admission-direction">{{direction}}</p>
        <p v-if="early" class="bst-admission-early">{{t('Для 5–8 и 10 классов это предварительный интерес к направлению, не заявление на поступление прямо сейчас.','5–8 va 10-sinflar uchun bu kelajakdagi yo‘nalishga qiziqish bildirishi, hozirgi qabul uchun ariza emas.','For grades 5–8 and 10, this expresses interest in future study, not an application for immediate enrollment.')}}</p>
        <p class="muted bst-admission-phone">{{t('Контактный телефон уже подтверждён при входе.','Telefon raqaming kirishda tasdiqlangan.','Your phone number was already verified at sign-in.')}}</p>
        <form class="form-stack" @submit.prevent="submit">
          <label>{{t('ФИО полностью','Familiya, ism, otasining ismi','Full name')}}
            <input v-model.trim="data.fullName" required minlength="5" maxlength="120" @input="fieldErrors.fullName=''" autocomplete="name" :placeholder="t('Фамилия Имя Отчество','Familiya Ism Sharif','Last name, first name, middle name')"/>
            <small v-if="fieldErrors.fullName" class="error-text" role="alert">{{fieldErrors.fullName}}</small>
          </label>
          <label>{{t('Дата рождения','Tug‘ilgan sana','Date of birth')}}
            <input v-model="data.birthDate" type="date" required :max="maxDate" @input="fieldErrors.birthDate=''"/>
            <small v-if="fieldErrors.birthDate" class="error-text" role="alert">{{fieldErrors.birthDate}}</small>
          </label>
          <label>{{t('В какой школе учишься или которую окончил(а)?','Qaysi maktabda o‘qiysan yoki qaysi maktabni bitirgansan?','Which school do you attend or did you graduate from?')}}
            <input v-model.trim="data.school" required minlength="1" maxlength="160" @input="fieldErrors.school=''" :placeholder="t('Название или номер школы','Maktab nomi yoki raqami','School name or number')"/>
            <small v-if="fieldErrors.school" class="error-text" role="alert">{{fieldErrors.school}}</small>
          </label>
          <label>{{t('Статус обучения','O‘qish holati','School status')}}
            <select v-model="data.schoolStatus" required>
              <option value="studying">{{t('Учусь в школе','Maktabda o‘qiyman','Currently studying')}}</option>
              <option value="graduated">{{t('Окончил(а) школу','Maktabni bitirganman','Graduated')}}</option>
            </select>
            <small v-if="fieldErrors.schoolStatus" class="error-text" role="alert">{{fieldErrors.schoolStatus}}</small>
          </label>
          <label class="consent"><input v-model="data.consent" type="checkbox" required/><span>{{t('Согласен(на) на обработку ФИО, даты рождения, школы и телефона только для рассмотрения заявки. Если я несовершеннолетний(ая), согласие получено от родителя или законного представителя.','Arizani ko‘rib chiqish uchun F.I.Sh., tug‘ilgan sana, maktab va telefon ma’lumotlarimni qayta ishlashga roziman. Voyaga yetmagan bo‘lsam, ota-onam yoki qonuniy vakilim rozilik bergan.','I consent to processing my name, birth date, school and phone solely for reviewing this application. If I am a minor, I have parental or guardian permission.')}}</span></label>
          <small v-if="fieldErrors.consent" class="error-text" role="alert">{{fieldErrors.consent}}</small>
          <p v-if="error" role="alert" class="error-text">{{error}}</p>
          <button class="btn btn-primary full" type="submit" :disabled="saving">{{saving?'...':t('Отправить заявку','Arizani yuborish','Submit application')}} <Send :size="17"/></button>
        </form>
      </template>
    </section>
  </div>
  </Teleport>
</template>
