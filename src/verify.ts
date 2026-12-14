import { renderSandbox } from '@tanstack/ai-sandbox-render'
import { checkReport, fixture } from './statements.ts'

export async function verifyQuery(query: string, signal: AbortSignal) {
  const verifier = await renderSandbox({ timeoutSeconds: 180 }).create({
    policy: { capabilities: { network: 'deny' } },
    signal,
  })
  console.log('Verification sandbox', verifier.id)
  try {
    await verifier.fs.write('/workspace/query.sql', query, { signal })
    for (const name of ['schema.sql', 'run_query.py', 'friday.sql', 'monday.sql']) {
      await verifier.fs.write('/workspace/' + name, await fixture(name), { signal })
    }
    const report = []
    for (const day of ['friday', 'monday'] as const) {
      const result = await verifier.process.exec(
        'python3 run_query.py schema.sql ' + day + '.sql query.sql',
        { cwd: '/workspace', signal },
      )
      if (result.exitCode !== 0) throw new Error(day + ' query failed: ' + result.stderr.trim())
      report.push({ statement: day, rows: checkReport(day, result.stdout) })
    }
    return report
  } finally {
    await verifier.destroy()
  }
}
