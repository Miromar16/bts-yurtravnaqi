import {post} from './api'
import type {useApp} from '../stores/app'

export async function prepareEntry(store:ReturnType<typeof useApp>) {
 const url=new URL(window.location.href)
 const fragment=new URLSearchParams(url.hash.slice(1))
 const token=url.searchParams.get('bst_login')||fragment.get('bst_login')
 const botLang=url.searchParams.get('lang')||fragment.get('lang')
 const visit=url.searchParams.get('bst_tg')==='1'
 if(botLang==='uz'||botLang==='ru'||botLang==='en')store.setLang(botLang)
 if(fragment.has('bst_login'))url.hash=''
 url.searchParams.delete('bst_login')
 url.searchParams.delete('lang')
 url.searchParams.delete('bst_tg')
 window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
 if(visit&&!token)void fetch('/api/telegram/site-visit',{method:'POST',credentials:'include',headers:{'x-bst-request':'1'}}).catch(()=>{})
 if(!token)return
 // Only the local Python bot uses one-time links. Production requires website OTP.
 if(import.meta.env.DEV && url.pathname==='/test' && /^[A-Za-z0-9_-]{40,100}$/.test(token)){
  try{
   const {user}=await post('/telegram/consume',{token})
   store.user=user
   return
  }catch{/* Expired links lead to normal sign-in. */}
 }
 window.history.replaceState(window.history.state,'','/login?redirect=/test')
}
