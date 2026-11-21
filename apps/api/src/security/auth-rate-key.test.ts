import {expect,it} from 'vitest'
import {authRateKey} from './auth-rate-key'
import type {Request} from 'express'
const secret='synthetic-bridge-rate-test-secret-123456789'
const request=(id:string,key:string)=>({path:'/api/telegram/bot/contact',body:{telegramId:id},get:()=>key}) as unknown as Request
it('does not let unauthenticated callers choose independent buckets',()=>{
 expect(authRateKey(request('100','invalid'),secret,'127.0.0.1')).toBe(authRateKey(request('200','invalid'),secret,'127.0.0.1'))
})
it('separates authenticated bot users sharing one server address',()=>{
 expect(authRateKey(request('100',secret),secret,'127.0.0.1')).not.toBe(authRateKey(request('200',secret),secret,'127.0.0.1'))
})
it('does not accept malformed identifiers as bucket keys',()=>{
 expect(authRateKey(request('invalid/id',secret),secret,'127.0.0.1')).toBe('ip:127.0.0.1')
})
