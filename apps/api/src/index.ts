import 'dotenv/config'
import { createPrismaClient } from './database'
import { createApp } from './app'

const prisma = createPrismaClient()
const app = createApp(prisma)
const port = Number(process.env.PORT) || 3000
const host = process.env.BST_API_BIND_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const server = app.listen(port, host, () => console.log(`BST API: http://${host}:${port}`))
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)) }))
}
