<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {Star,CheckCircle2} from 'lucide-vue-next'
import {post} from '../lib/api'
import {useApp} from '../stores/app'
const props=defineProps<{sessionId:string;initialRating:number|null}>()
const store=useApp()
const saved=ref<number|null>(props.initialRating),chosen=ref(0),busy=ref(false),failed=ref(false)
watch(()=>props.initialRating,v=>{saved.value=v;chosen.value=0;failed.value=false})
const copy=computed(()=>store.lang==='ru'?{title:'Тест пройден',subtitle:'Насколько полезным был тест?',send:'Отправить оценку',sending:'Отправляем…',thanks:'Спасибо за Вашу оценку!',fail:'Не удалось сохранить оценку. Попробуйте ещё раз.',low:'Не полезен',high:'Очень полезен',rating:'Оценка'}:store.lang==='en'?{title:'Test complete',subtitle:'How helpful was the test?',send:'Submit rating',sending:'Submitting…',thanks:'Thank you for your feedback!',fail:'Could not save your rating. Please try again.',low:'Not helpful',high:'Very helpful',rating:'Rating'}:{title:'Test yakunlandi',subtitle:'Test siz uchun qanchalik foydali bo‘ldi?',send:'Bahoni yuborish',sending:'Yuborilmoqda…',thanks:'Bahoyingiz uchun rahmat!',fail:'Bahoni saqlab bo‘lmadi. Qayta urinib ko‘ring.',low:'Foydali emas',high:'Juda foydali',rating:'Baho'})
async function submit(){
 if(busy.value||saved.value!==null||chosen.value<1||chosen.value>5)return
 busy.value=true;failed.value=false
 try{const response=await post(`/tests/sessions/${encodeURIComponent(props.sessionId)}/feedback`,{rating:chosen.value});if(!Number.isInteger(response.rating)||response.rating<1||response.rating>5)throw Error('Invalid rating');saved.value=response.rating}catch{failed.value=true}finally{busy.value=false}
}
</script>
<template>
 <section class="test-feedback" :aria-label="copy.title">
  <div class="feedback-copy"><h2>{{copy.title}}</h2><p v-if="saved===null">{{copy.subtitle}}</p></div>
  <div v-if="saved!==null" class="feedback-done" role="status"><CheckCircle2 :size="24"/><div><strong>{{copy.thanks}}</strong><div class="feedback-saved">{{saved}} / 5 <Star :size="16" fill="currentColor"/></div></div></div>
  <form v-else class="feedback-form" @submit.prevent="submit">
   <div class="feedback-picker">
    <div class="feedback-stars" role="group" :aria-label="copy.subtitle">
     <button v-for="n in 5" :key="n" type="button" :disabled="busy" :aria-label="`${copy.rating}: ${n}/5`" :aria-pressed="chosen===n" :class="{selected:n<=chosen}" @click="chosen=n;failed=false"><Star :size="25" :fill="n<=chosen?'currentColor':'none'"/></button>
    </div>
    <div class="feedback-scale"><span>{{copy.low}}</span><span>{{copy.high}}</span></div>
   </div>
   <button type="submit" class="btn btn-primary feedback-submit" :disabled="!chosen||busy">{{busy?copy.sending:copy.send}}</button>
   <p v-if="failed" class="feedback-error" role="alert">{{copy.fail}}</p>
  </form>
 </section>
</template>
<style scoped>
.test-feedback {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: clamp(14px, 2vw, 24px);
  background: #fff;
  border: 1px solid #e9e3d3;
  border-left: 4px solid var(--gold, #d6ad42);
  color: #15183e;
}
.feedback-copy h2 { margin: 0; font-size: clamp(20px, 2vw, 26px); }
.feedback-copy p { margin: 4px 0 0; color: #49536e; font-size: 14px; line-height: 1.45; }
.feedback-form {
  display: grid;
  grid-template-columns: minmax(244px, 300px) auto;
  align-items: start;
  gap: 10px 20px;
}
.feedback-stars { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.feedback-stars button {
  display: grid;
  place-items: center;
  padding: 0;
  min-height: 46px;
  border: 1px solid #d9dce6;
  background: #faf9f5;
  color: #626b84;
  border-radius: 8px;
}
.feedback-stars button.selected { color: #956600; background: #fff2c9; border-color: #d6ad42; }
.feedback-stars button:focus-visible { outline: 2px solid #a97b12; outline-offset: 2px; }
.feedback-scale { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: #535d78; margin-top: 5px; }
.feedback-submit { min-height: 46px; }
.feedback-submit:disabled { opacity: .65; cursor: not-allowed; }
.feedback-done, .feedback-saved { display: flex; align-items: center; gap: 10px; }
.feedback-done { color: #226748; }
.feedback-saved { gap: 5px; color: #956600; }
.feedback-error { grid-column: 1 / -1; color: #a22c2c; font-size: 13px; margin: 0; }
@media (max-width: 880px) {
  .test-feedback { flex-direction: column; align-items: stretch; gap: 12px; }
  .feedback-form { grid-template-columns: 1fr auto; }
}
@media (max-width: 560px) {
  .feedback-form { grid-template-columns: 1fr; }
}
</style>
