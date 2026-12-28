import {defineStore} from 'pinia'
import {ref,watch} from 'vue'
import {translate,type AppLanguage} from '../lib/i18n'
import {api,ApiError,connectionMessage} from '../lib/api'
export const useApp=defineStore('app',()=>{
 const saved=localStorage.getItem('bst-lang')
 const lang=ref<AppLanguage>(saved==='en'||saved==='ru'?saved:'uz')
 const user=ref<any>(null)
 const authError=ref('')
 const busy=ref(false)
 const label=(key:string,uz:string)=>translate(lang.value,key,uz)
 function setLang(next:AppLanguage){lang.value=next}
 watch(lang,next=>{
  localStorage.setItem('bst-lang',next)
  document.documentElement.lang=next==='uz'?'uz-Latn':next
  document.title=next==='uz'?'BST YURT RAVNAQI — Kelajagingizni bugun boşlang':next==='ru'?'BST YURT RAVNAQI — Ваше будущее начинается здесь':'BST YURT RAVNAQI — Find your future'
 },{immediate:true})
 // False means identity could not be checked, not that the session was rejected.
 async function checkAuth(){authError.value='';try{user.value=(await api('/auth/me')).user;return true}catch(error){if(error instanceof ApiError&&error.status===401){user.value=null;return true}authError.value=connectionMessage();return false}}
 async function logout(){await api('/auth/logout',{method:'POST'});localStorage.removeItem('bst-active-session');user.value=null}
 return{lang,user,authError,busy,label,setLang,checkAuth,logout}
})
