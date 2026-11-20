import {defineStore} from 'pinia'
import {ref,watch} from 'vue'
import {translate,type AppLanguage} from '../lib/i18n'
import {api} from '../lib/api'
export const useApp=defineStore('app',()=>{
 const saved=localStorage.getItem('bst-lang')
 const lang=ref<AppLanguage>(saved==='en'||saved==='ru'?saved:'uz')
 const user=ref<any>(null)
 const busy=ref(false)
 const label=(key:string,uz:string)=>translate(lang.value,key,uz)
 function setLang(next:AppLanguage){lang.value=next}
 watch(lang,next=>{
  localStorage.setItem('bst-lang',next)
  document.documentElement.lang=next==='uz'?'uz-Latn':next
  document.title=next==='uz'?'BST Navigator — Kelajagingni bugun başla':next==='ru'?'BST Navigator — Твоё будущее начинается здесь':'BST Navigator — Find your future'
 },{immediate:true})
 async function checkAuth(){try{user.value=(await api('/auth/me')).user}catch{user.value=null}}
 async function logout(){await api('/auth/logout',{method:'POST'});user.value=null}
 return{lang,user,busy,label,setLang,checkAuth,logout}
})
