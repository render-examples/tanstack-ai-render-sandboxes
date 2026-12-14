import { chat } from '@tanstack/ai'
import {
  createSecrets,
  defineSandbox,
  defineWorkspace,
  fileSkill,
  withSandbox,
} from '@tanstack/ai-sandbox'
import { renderSandbox } from '@tanstack/ai-sandbox-render'
import { z } from 'zod'
import type { selectAgent } from './providers.ts'
import { fixture } from './statements.ts'

const prompt = [
  'Reconcile payout ledger events with bank transfers. Inspect schema.sql and friday.sql in /workspace.',
  'Count each ledger event ID once. Replays are identical. Charges add money, fees and refunds subtract it.',
  'Sum every bank transfer. Include payouts present on either side and treat missing amounts as zero.',
  'Return one read-only SQLite query listing only mismatches, ordered by payout_id.',
  'Use these columns in order: payout_id, expected_cents, deposited_cents, delta_cents (deposited minus expected).',
  'Write a candidate to query.sql and test it with python3 run_query.py schema.sql friday.sql query.sql.',
  'Return the tested query in the sql field. It must also work on another statement with the same schema.',
].join('\n')

export async function writeQuery(
  agent: ReturnType<typeof selectAgent>,
  abortController: AbortController,
) {
  const files = await Promise.all(
    ['schema.sql', 'friday.sql', 'run_query.py'].map(async (path) =>
      fileSkill({ path, content: await fixture(path) }),
    ),
  )
  const sandbox = defineSandbox({
    id: 'payout-reconciliation',
    provider: renderSandbox({ timeoutSeconds: 600 }),
    workspace: defineWorkspace({
      source: { type: 'none' },
      skills: files,
      secrets: createSecrets(agent.secrets),
      setup: [agent.install],
    }),
    lifecycle: { reuse: 'none', destroyOnComplete: true },
    fileEvents: false,
    hooks: { onReady: (handle) => console.log('Agent sandbox', handle.id) },
  })
  const result = await chat({
    threadId: crypto.randomUUID(),
    adapter: agent.adapter,
    middleware: [withSandbox(sandbox)],
    messages: [{ role: 'user', content: prompt }],
    outputSchema: z.object({ sql: z.string() }),
    stream: false,
    abortController,
  })
  if (!result.sql.trim() || Buffer.byteLength(result.sql) > 32768)
    throw new Error('Expected a query of 1–32768 bytes.')
  return result.sql
}
