import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { config } from 'dotenv'

const require = createRequire(import.meta.url)

/**
 * Integration tests write to a REAL Postgres: refuse anything that is not clearly a test database,
 * then apply the real migrations (tables are truncated per test).
 */
export default function setup(): void {
  config({ path: '.env', quiet: true })
  const url = process.env.DATABASE_URL_TEST
  if (!url)
    throw new Error('DATABASE_URL_TEST is required to run integration tests (see .env.example)')
  const name = decodeURIComponent(new URL(url).pathname.replace(/^\//, ''))
  if (!name.toLowerCase().includes('test')) {
    throw new Error(`Refusing to run integration tests: database "${name}" does not contain "test"`)
  }
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  })
}
