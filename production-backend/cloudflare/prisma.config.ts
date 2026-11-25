import { defineConfig } from 'prisma/config'

// CLI-only configuration. Deployed Workers use the D1 binding and PrismaD1 adapter.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: 'file:./schema-only.db' },
})
