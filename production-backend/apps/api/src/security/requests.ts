import type { RequestHandler } from 'express'
import {randomUUID} from 'node:crypto'

// A browser cannot add this header cross-origin without a successful CORS preflight.
export const requestProtection:RequestHandler=(req,res,next)=>{
 res.locals.requestId=randomUUID()
 res.setHeader('X-Request-ID',res.locals.requestId)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 if(['GET','HEAD','OPTIONS'].includes(req.method))return next()
 if(req.path.startsWith('/api/telegram/bot/')||req.path==='/api/telegram/webhook')return next()
 const supplied=req.get('origin')
 const target=`${req.protocol}://${req.get('host')}`
 const allowed=(res.locals.allowedOrigins as string[]|undefined)||[]
 if(supplied&&(supplied==='null'||(!allowed.includes(supplied)&&supplied!==target))){res.status(403).json({error:'Invalid request origin'});return}
 if(req.get('sec-fetch-site')==='cross-site'&&!supplied){res.status(403).json({error:'Cross-site request denied'});return}
 if(!supplied&&req.get('x-bst-request')!=='1'){res.status(403).json({error:'Request verification header required'});return}
 next()
}
