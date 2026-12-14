import { chat } from '@tanstack/ai'
import {
  createSecrets,
  defineSandbox,
  defineWorkspace,
  fileSkill,
  withSandbox,
} from '@tanstack/ai-sandbox'
import { renderSandbox } from '@tanstack/ai-sandbox-render'
import type { selectAgent } from './providers.ts'
import { readQueryFile } from './query-file.ts'
import { fixture } from './statements.ts'

const prompt = [
  'Reconcile payout ledger events with bank transfers. Inspect schema.sql and friday.sql in /workspace.',
  'Count each ledger event ID once. Replays are identical. Charges add money, fees and refunds subtract it.',
  'Sum every bank transfer. Include payouts present on either side and treat missing amounts as zero.',
  'Write one read-only SQLite query listing only mismatches, ordered by payout_id.',
  'Use these columns in order: payout_id, expected_cents, deposited_cents, delta_cents (deposited minus expected).',
  'Save it to /workspace/query.sql and test that file with python3 run_query.py schema.sql friday.sql query.sql.',
  'Leave the final query in that file. It must also work on another statement with the same schema.',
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
  const run = { threadId: crypto.randomUUID(), runId: crypto.randomUUID() }
  const sandbox = defineSandbox({
    id: 'payout-reconciliation',
    provider: renderSandbox({ timeoutSeconds: 600 }),
    workspace: defineWorkspace({
      source: { type: 'none' },
      skills: files,
      secrets: createSecrets(agent.secrets),
      setup: [agent.install],
    }),
    lifecycle: { reuse: 'none', destroyOnComplete: false },
    fileEvents: false,
    hooks: { onReady: (handle) => console.log('Agent sandbox', handle.id) },
  })
  try {
    await chat({
      ...run,
      adapter: agent.adapter,
      middleware: [withSandbox(sandbox)],
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      abortController,
    })
    const signal = abortController.signal
    signal.throwIfAborted()
    const handle = await sandbox.ensureExisting({ ...run, signal })
    if (!handle) throw new Error('Agent sandbox unavailable for query.sql retrieval.')
    return await readQueryFile(handle.fs, signal)
  } finally {
    await sandbox.destroy(run)
  }
}
