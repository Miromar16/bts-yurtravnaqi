import type { ErrorRequestHandler } from 'express'
import { Prisma } from '../../generated/client/index.js'
import { ZodError, flattenError } from 'zod'

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Ma’lumotlar notögri', details: flattenError(err) })
    return
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    res.status(err.code === 'P2025' ? 404 : 400).json({ error: 'Ma’lumotlar xatosi: ' + err.code })
    return
  }
  const error = err as { status?: number; message?: string }
  // Operational details and request bodies must never reach the HTTP response or logs.
  if (!error.status || error.status >= 500) console.error('API request failed', err instanceof Error ? err.name : 'UnknownError')
  res.status(error.status || 500).json({ error: error.status && error.status < 500 ? error.message : 'Server xatosi' })
}
