import 'dotenv/config'
import { createApp } from './app'
import { createPrismaClient } from './database'

const db = createPrismaClient()
const app = createApp(db)
const port = Number(process.env.PORT || 3000)
const host = process.env.BST_API_BIND_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const server = app.listen(port, host, () => console.log(`BST API: http://${host}:${port}`))
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(async () => { await db.$disconnect() }))
}
