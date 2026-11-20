import {defineStore} from 'pinia'
import {ref,computed} from 'vue'
import {api} from '../lib/api'
export const useApp=defineStore('app',()=>{
 const lang=ref<'uz'|'ru'>((localStorage.getItem('bst-lang')==='ru'?'ru':'uz'))
 const user=ref<any>(null)
 const busy=ref(false)
 const isRu=computed(()=>lang.value==='ru')
 const label=(ru:string,uz:string)=>isRu.value?ru:uz
 function setLang(next:'uz'|'ru'){lang.value=next;localStorage.setItem('bst-lang',next);document.documentElement.lang=next}
 async function checkAuth(){try{user.value=(await api('/auth/me')).user}catch{user.value=null}}
 async function logout(){await api('/auth/logout',{method:'POST'});user.value=null}
 return{lang,user,busy,isRu,label,setLang,checkAuth,logout}
})
