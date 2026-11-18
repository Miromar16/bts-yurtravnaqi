import {createApp} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHistory} from 'vue-router'
import App from './App.vue'
import Home from './views/Home.vue'
import Test from './views/Test.vue'
import Results from './views/Results.vue'
import Opportunities from './views/Opportunities.vue'
import Institution from './views/Institution.vue'
import Dashboard from './views/Dashboard.vue'
import Compare from './views/Compare.vue'
import Login from './views/Login.vue'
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
 {path:'/:catchAll(.*)',redirect:'/'}
]
const router=createRouter({history:createWebHistory(),routes,scrollBehavior(to,_from,saved){
 if(saved)return saved
 if(to.hash)return new Promise(resolve=>setTimeout(()=>resolve({el:to.hash,top:92,behavior:'smooth'}),100))
 return {top:0}
}})
createApp(App).use(createPinia()).use(router).mount('#app')
