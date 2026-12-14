import { renderSandbox } from '@tanstack/ai-sandbox-render'
import { checkReport, fixture } from './statements.ts'

export async function verifyQuery(
  query: { bytes: Uint8Array; sha256: string },
  signal: AbortSignal,
) {
  const verifier = await renderSandbox({ timeoutSeconds: 180 }).create({
    policy: { capabilities: { network: 'deny' } },
    signal,
  })
  console.log('Verification sandbox', verifier.id)
  try {
    await verifier.fs.write('/workspace/query.sql', query.bytes, { signal })
    const digest = await verifier.process.exec('sha256sum /workspace/query.sql', { signal })
    if (digest.exitCode !== 0 || digest.stdout.split(/\s+/)[0] !== query.sha256) {
      throw new Error('Verifier query.sql does not match the downloaded file.')
    }
    console.log('Verifier query.sql SHA-256', query.sha256)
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
      const rows = checkReport(day, result.stdout)
      console.log('Verified', day, 'with', rows.length, 'exceptions')
      report.push({ statement: day, rows })
    }
    return report
  } finally {
    await verifier.destroy()
  }
}
