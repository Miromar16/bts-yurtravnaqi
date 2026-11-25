import {createHash,timingSafeEqual} from 'node:crypto'
import type {Request} from 'express'

// Bot users share the bot server's IP. Only an authenticated bridge may select
// a Telegram-specific bucket; arbitrary client bodies cannot split IP limits.
export function authRateKey(req:Pick<Request,'path'|'body'|'get'>,secret:string|undefined,peer:string){
 const id=req.body?.telegramId
 if(req.path.startsWith('/api/telegram/bot/')&&secret&&secret.length>=32&&typeof id==='string'&&/^\d{1,20}$/.test(id)){
  const expected=createHash('sha256').update(secret).digest()
  const actual=createHash('sha256').update(req.get('x-bst-bot-secret')||'').digest()
  if(timingSafeEqual(expected,actual))return 'telegram:'+id
 }
 return 'ip:'+peer
}
