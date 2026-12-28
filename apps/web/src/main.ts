import {prepareEntry} from './lib/entry'
import {createApp} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHistory} from 'vue-router'
import App from './App.vue'
import {useApp} from './stores/app'
import Home from './views/Home.vue'
const Test=()=>import('./views/Test.vue')
const Results=()=>import('./views/Results.vue')
const Opportunities=()=>import('./views/Opportunities.vue')
const History=()=>import('./views/History.vue')
const Institution=()=>import('./views/Institution.vue')
const Dashboard=()=>import('./views/Dashboard.vue')
const Compare=()=>import('./views/Compare.vue')
const Login=()=>import('./views/Login.vue')
import './style.css'
import './style-3d.css'
import './readability.css'
import './alumni-carousel.css'
import './campus-design.css'
import './opportunities-rebuild.css'
import './digital-portal.css'
import './grade-recommendations.css'
import './typography-contrast.css'
import './telegram-admissions.css'
const routes=[
 {path:'/',component:Home},{path:'/test',component:Test},{path:'/results/:id',component:Results},
 {path:'/catalog',redirect:{path:'/',hash:'#directions'}},{path:'/opportunities',component:Opportunities},{path:'/institutions/:id',component:Institution},
 {path:'/dashboard',component:Dashboard},{path:'/compare',component:Compare},
 {path:'/login',component:Login},
 {path:'/history',component:History},
 {path:'/:catchAll(.*)',redirect:'/'}
]
const pinia=createPinia()
async function boot(){
const appStore=useApp(pinia)
await prepareEntry(appStore)
const router=createRouter({history:createWebHistory(),routes,scrollBehavior(to,_from,saved){
 if(saved)return saved
 if(/^#[a-zA-Z][\w-]*$/.test(to.hash))return new Promise(resolve=>setTimeout(()=>resolve({el:to.hash,top:92,behavior:'smooth'}),100))
 return {top:0}
}})
// Protect the assessment and result pages even when the URL is entered directly.
router.beforeEach(async to => {
 if(to.path!=='/test' && !to.path.startsWith('/results/'))return true
 const store=useApp(pinia)
 const checked=await store.checkAuth()
 if(!checked)return true
 if(!store.user || store.user.role!=='student'){
  localStorage.removeItem('bst-active-session')
  return {path:'/login',query:{redirect:to.path==='/test'?'/test':to.fullPath}}
 }
 return true
})
const app=createApp(App).use(pinia).use(router)
await router.isReady()
app.mount('#app')
if(!/^\/(test$|results\/|dashboard$)/.test(router.currentRoute.value.path))void appStore.checkAuth()
}
void boot()

import './mobile-polish.css'
