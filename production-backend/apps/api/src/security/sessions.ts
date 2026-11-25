import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import type { Response } from 'express'

export const AUTH_ISSUER='bst-navigator'
export const AUTH_AUDIENCE='bst-web'
export type Identity={id:string;role:string;authVersion:3}
export type SessionRecord={id:string;userId:string;role:string;expiresAt:Date;user:{role:string}}
export interface SessionStore {
 find(id:string):Promise<SessionRecord|null>
 create(data:{id:string;userId:string;role:string;expiresAt:Date}):Promise<unknown>
 remove(id:string):Promise<unknown>
 purge(before:Date):Promise<unknown>
}
const roles=['student','admin','consultant']
export function createSessionSecurity(secret:string,production:boolean,store:SessionStore){
 function decode(token:string){
  try{
   const c=jwt.verify(token,secret,{algorithms:['HS256'],issuer:AUTH_ISSUER,audience:AUTH_AUDIENCE,maxAge:'7d'})
   if(typeof c==='string'||c.authVersion!==3||typeof c.id!=='string'||c.sub!==c.id||typeof c.jti!=='string'||!roles.includes(c.role)||!Number.isInteger(c.exp))return
   return c as jwt.JwtPayload & Identity & {jti:string}
  }catch{return}
 }
 return {
  async authenticate(token:string):Promise<Identity|undefined>{
   const claims=decode(token)
   if(!claims)return
   const session=await store.find(claims.jti)
   if(!session||session.userId!==claims.id||session.role!==claims.role||session.expiresAt.getTime()<=Date.now())return
   if(claims.role!=='student'&&session.user.role!==claims.role)return
   return {id:claims.id,role:claims.role,authVersion:3}
  },
  async issue(res:Response,identity:{id:string;role:string}){
   if(!roles.includes(identity.role))throw new Error('Invalid session role')
   const id=randomUUID(),expiresAt=new Date(Date.now()+7*86400_000)
   await store.purge(new Date())
   await store.create({id,userId:identity.id,role:identity.role,expiresAt})
   const token=jwt.sign({...identity,authVersion:3},secret,{algorithm:'HS256',expiresIn:'7d',subject:identity.id,jwtid:id,issuer:AUTH_ISSUER,audience:AUTH_AUDIENCE})
   res.cookie('bst_auth',token,{httpOnly:true,sameSite:'lax',secure:production,maxAge:7*86400_000,path:'/'})
  },
  async revoke(token:string){const claims=decode(token);if(claims)await store.remove(claims.jti)},
 }
}
