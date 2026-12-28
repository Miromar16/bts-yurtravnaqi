import 'dotenv/config'
import { defineConfig } from 'prisma/config'
import { sqliteUrl } from '../../scripts/sqlite-url.mjs'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: sqliteUrl(process.env.DATABASE_URL ?? 'file:./dev.db') },
})
