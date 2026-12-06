<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {Star,CheckCircle2} from 'lucide-vue-next'
import {post} from '../lib/api'
import {useApp} from '../stores/app'
const props=defineProps<{sessionId:string;initialRating:number|null}>()
const store=useApp()
const saved=ref<number|null>(props.initialRating),chosen=ref(0),busy=ref(false),failed=ref(false)
watch(()=>props.initialRating,v=>{saved.value=v;chosen.value=0;failed.value=false})
const copy=computed(()=>store.lang==='ru'?{title:'Оцените BST Navigator',subtitle:'Насколько Вам был полезен тест? Ваша оценка поможет нам улучшить платформу.',send:'Отправить оценку',sending:'Отправляем…',thanks:'Спасибо за Вашу оценку!',fail:'Не удалось сохранить оценку. Попробуйте ещё раз.',low:'Не полезен',high:'Очень полезен',rating:'Оценка'}:store.lang==='en'?{title:'Rate BST Navigator',subtitle:'How helpful was the test? Your feedback helps us improve the platform.',send:'Submit rating',sending:'Submitting…',thanks:'Thank you for your feedback!',fail:'Could not save your rating. Please try again.',low:'Not helpful',high:'Very helpful',rating:'Rating'}:{title:'BST Navigator’ni baholang',subtitle:'Test Siz uchun qanchalik foydali bo‘ldi? Bahoyingiz platformani yaxshilashimizga yordam beradi.',send:'Bahoni yuborish',sending:'Yuborilmoqda…',thanks:'Bahoyingiz uchun rahmat!',fail:'Bahoni saqlab bo‘lmadi. Qayta urinib ko‘ring.',low:'Foydali emas',high:'Juda foydali',rating:'Baho'})
async function submit(){
 if(busy.value||saved.value!==null||chosen.value<1||chosen.value>5)return
 busy.value=true;failed.value=false
 try{const response=await post(`/tests/sessions/${encodeURIComponent(props.sessionId)}/feedback`,{rating:chosen.value});if(!Number.isInteger(response.rating)||response.rating<1||response.rating>5)throw Error('Invalid rating');saved.value=response.rating}catch{failed.value=true}finally{busy.value=false}
}
</script>
<template>
 <section class="test-feedback" :aria-label="copy.title">
  <div class="feedback-copy"><h2>{{copy.title}}</h2><p>{{copy.subtitle}}</p></div>
  <div v-if="saved!==null" class="feedback-done" role="status"><CheckCircle2 :size="24"/><div><strong>{{copy.thanks}}</strong><div class="feedback-saved">{{saved}} / 5 <Star :size="16" fill="currentColor"/></div></div></div>
  <form v-else class="feedback-form" @submit.prevent="submit">
   <div class="feedback-stars" role="group" :aria-label="copy.rating">
    <button v-for="n in 5" :key="n" type="button" :disabled="busy" :aria-label="`${copy.rating}: ${n}/5`" :aria-pressed="chosen===n" :class="{selected:n<=chosen}" @click="chosen=n;failed=false"><Star :size="27" :fill="n<=chosen?'currentColor':'none'"/><span>{{n}}</span></button>
   </div>
   <div class="feedback-scale"><span>{{copy.low}}</span><span>{{copy.high}}</span></div>
   <button type="submit" class="btn btn-primary feedback-submit" :disabled="!chosen||busy">{{busy?copy.sending:copy.send}}</button>
   <p v-if="failed" class="feedback-error" role="alert">{{copy.fail}}</p>
  </form>
 </section>
</template>
<style scoped>
.test-feedback{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;background:#fff;border:1px solid #e9e3d3;border-left:4px solid #d6ad42;padding:clamp(20px,3vw,36px);margin:28px 0;color:#15183e}.feedback-copy{flex:1 1 260px}.feedback-copy h2{font-size:clamp(21px,2.3vw,29px);margin:0 0 8px;color:#15183e}.feedback-copy p{margin:0;color:#535d78;line-height:1.55}.feedback-form{flex:0 1 320px;width:100%;max-width:320px}.feedback-stars{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.feedback-stars button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:58px;border:1px solid #d9dce6;background:#faf9f5;color:#626b84;border-radius:8px;cursor:pointer;font-weight:600}.feedback-stars button.selected{color:#956600;background:#fff2c9;border-color:#d6ad42}.feedback-stars button:focus-visible{outline:2px solid #a97b12;outline-offset:3px}.feedback-scale{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#626b84;margin:7px 0 13px}.feedback-submit{width:100%;justify-content:center}.feedback-submit:disabled{opacity:.55;cursor:not-allowed}.feedback-done{display:flex;align-items:center;gap:12px;color:#226748}.feedback-saved{display:flex;align-items:center;gap:6px;color:#956600;margin-top:6px}.feedback-error{color:#a22c2c;font-size:13px;margin:8px 0 0}@media(max-width:600px){.feedback-form{max-width:none;flex-basis:100%}}
</style>
