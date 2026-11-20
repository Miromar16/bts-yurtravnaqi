import {createApp} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHistory} from 'vue-router'
import App from './App.vue'
import Home from './views/Home.vue'
import Test from './views/Test.vue'
import Results from './views/Results.vue'
import Catalog from './views/Catalog.vue'
import Institution from './views/Institution.vue'
import Dashboard from './views/Dashboard.vue'
import Compare from './views/Compare.vue'
import Login from './views/Login.vue'
import Admin from './views/Admin.vue'
import './style.css'
import './style-3d.css'
const routes=[
 {path:'/',component:Home},{path:'/test',component:Test},{path:'/results/:id',component:Results},
 {path:'/catalog',component:Catalog},{path:'/institutions/:id',component:Institution},
 {path:'/dashboard',component:Dashboard},{path:'/compare',component:Compare},
 {path:'/login',component:Login},{path:'/admin',component:Admin},
 {path:'/:catchAll(.*)',redirect:'/'}
]
const router=createRouter({history:createWebHistory(),routes,scrollBehavior(){return {top:0}}})
createApp(App).use(createPinia()).use(router).mount('#app')
