import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { selectAgent } from '../src/providers.ts'
import { checkReport, type Statement } from '../src/statements.ts'

const reference = await readFile(new URL('./reference.sql', import.meta.url), 'utf8')
function runSQL(statement: Statement, path: string) {
  return spawnSync(
    'python3',
    ['fixtures/run_query.py', 'fixtures/schema.sql', 'fixtures/' + statement + '.sql', path],
    { encoding: 'utf8' },
  )
}

for (const day of ['friday', 'monday'] as const) {
  test('reference query reconciles ' + day, () => {
    const run = runSQL(day, 'test/reference.sql')
    assert.equal(run.status, 0, run.stderr || run.error?.message)
    checkReport(day, run.stdout)
  })
}

test('replaying refunds produces a plausible but incorrect Monday report', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'payout-query-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const path = join(temp, 'duplicate-events.sql')
  await writeFile(path, reference.replace('SELECT DISTINCT', 'SELECT'))
  const run = runSQL('monday', path)
  assert.equal(run.status, 0)
  assert.throws(() => checkReport('monday', run.stdout), /Incorrect reconciliation/)
})

test('SQLite rejects a query that changes the fixture', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'payout-query-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const path = join(temp, 'mutation.sql')
  await writeFile(path, 'DELETE FROM ledger')
  const run = runSQL('friday', path)
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /not authorized/)
})

const render = { RENDER_API_KEY: 'test-render', RENDER_WORKSPACE_ID: 'tea-test' }
test('each agent needs only its own model key', () => {
  const claude = selectAgent('claude', { ...render, ANTHROPIC_API_KEY: 'test-claude' })
  assert.equal(claude.adapter.name, 'claude-code')
  assert.deepEqual(claude.secrets, { ANTHROPIC_API_KEY: 'test-claude' })
  const codex = selectAgent('codex', { ...render, OPENAI_API_KEY: 'test-openai' })
  assert.equal(codex.adapter.name, 'codex')
  assert.deepEqual(codex.secrets, { CODEX_API_KEY: 'test-openai' })
})

test('invalid agent and missing keys fail before provisioning', () => {
  assert.throws(() => selectAgent('other', {}), /Usage/)
  assert.throws(() => selectAgent('codex', {}), /RENDER_API_KEY/)
  assert.throws(() => selectAgent('codex', render), /OPENAI_API_KEY/)
  assert.throws(() => selectAgent('claude', render), /ANTHROPIC_API_KEY/)
})
