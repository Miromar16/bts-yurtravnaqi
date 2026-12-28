import { isIP } from 'node:net'
import {expressFetch,dispatchTelegramNotices} from './api'
export interface Env {
 DB:D1Database; ASSETS:Fetcher; JWT_SECRET:string; ADMIN_SERVICE_SECRET?:string; BST_BOT_BRIDGE_SECRET?:string;
 TELEGRAM_BOT_TOKEN:string; TELEGRAM_WEBHOOK_SECRET:string; PUBLIC_SITE_ORIGIN:string;
 CF_ACCESS_TEAM_DOMAIN:string; CF_ACCESS_AUD:string; CF_ADMIN_EMAILS:string;
 NODE_ENV:string; WEB_ORIGIN?:string; ADMIN_ORIGIN?:string; BST_DEV_OTP?:string; BST_TELEGRAM_ANALYTICS?:string;
 PORT?:string; BST_API_BIND_HOST?:string;
}
export default {
 async fetch(request:Request<unknown, IncomingRequestCfProperties>,env:Env,ctx:ExecutionContext):Promise<Response>{
  const url=new URL(request.url)
  if(url.pathname.startsWith('/api/')){
   const headers=new Headers(request.headers)
   headers.delete('x-bst-client-ip');headers.delete('x-forwarded-for');headers.delete('x-real-ip')
   const edgeIp=request.cf?request.headers.get('CF-Connecting-IP'):null
   headers.set('x-bst-client-ip',edgeIp&&isIP(edgeIp)?edgeIp:'127.0.0.1')
   const response=await expressFetch.fetch!(new Request(request,{headers}) as typeof request,env,ctx)
   if(url.pathname==='/api/admissions' && request.method==='POST' && (response.status===201||response.status===200))ctx.waitUntil(dispatchTelegramNotices())
   return response
  }
  if(url.pathname==='/admin'||url.pathname.startsWith('/admin/')){
   // Old bookmarks can move to the independent administrator host. Never
   // serve admin assets from the public BST worker.
   const target=String(env.ADMIN_ORIGIN||'').replace(/\/$/,'')
   if(/^https:\/\/[^/]+$/.test(target))return Response.redirect(`${target}/`,302)
   return new Response('The administration panel is a separate Cloudflare application.',{status:404})
  }
  const asset=await env.ASSETS.fetch(request)
  const headers=new Headers(asset.headers)
  headers.set('X-Content-Type-Options','nosniff')
  headers.set('X-Frame-Options','DENY')
  headers.set('Referrer-Policy','no-referrer')
  headers.set('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
  if(url.protocol==='https:')headers.set('Strict-Transport-Security','max-age=31536000')
  return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers})
 },
 async scheduled(_event:ScheduledController,_env:Env,ctx:ExecutionContext):Promise<void>{
  ctx.waitUntil(dispatchTelegramNotices())
 }
} satisfies ExportedHandler<Env>
