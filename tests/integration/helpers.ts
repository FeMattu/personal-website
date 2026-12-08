// IMPORT THIS FIRST in every integration test: it points Prisma at the test database before
// `@/lib/db/prisma` is evaluated and refuses anything that is not clearly a test database.
import { config } from 'dotenv'

config({ path: '.env', quiet: true })

const testUrl = process.env.DATABASE_URL_TEST
if (!testUrl) throw new Error('DATABASE_URL_TEST is required for integration tests')
const dbName = decodeURIComponent(new URL(testUrl).pathname.replace(/^\//, ''))
if (!dbName.toLowerCase().includes('test')) {
  throw new Error(`Refusing to touch database "${dbName}": its name must contain "test"`)
}
process.env.DATABASE_URL = testUrl

const TABLES = [
  'Role',
  'Entry',
  'SkillGroup',
  'Photo',
  'PhotoCategory',
  'Project',
  'Publication',
  'ChangeLog',
  'Message',
  'SiteSettings',
]

/** Empties every content table (auth tables are untouched). */
export async function truncateContent(): Promise<void> {
  const { prisma } = await import('@/lib/db/prisma')
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(', ')} CASCADE`)
}
