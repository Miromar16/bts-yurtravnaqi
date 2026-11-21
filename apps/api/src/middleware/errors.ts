import type { ErrorRequestHandler } from 'express'
import { Prisma } from '../../generated/client/index.js'
import { ZodError, flattenError } from 'zod'

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Ma’lumotlar notögri', details: flattenError(err) })
    return
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    res.status(err.code==='P2025'?404:['P2002','P2003','P2014','P2034'].includes(err.code)?409:['P1001','P1002','P1008','P1017','P2010','P2021','P2022'].includes(err.code)?503:400).json({ error: 'Ma’lumotlar xatosi: ' + err.code })
    return
  }
  const error = err as { status?: number; message?: string; type?: string }
  if(error.type==='entity.parse.failed'){res.status(400).json({error:'Malformed JSON'});return}
  if(error.status===413){res.status(413).json({error:'Request body too large'});return}
  // Operational details and request bodies must never reach the HTTP response or logs.
  if (!error.status || error.status >= 500) console.error('API request failed',{requestId:res.locals.requestId,error:err instanceof Error?err.name:'UnknownError'})
  res.status(error.status || 500).json({ error: error.status && error.status < 500 ? error.message : 'Server xatosi' })
}
