import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { writeQuery } from './agent.ts'
import { selectAgent } from './providers.ts'
import { verifyQuery } from './verify.ts'

async function main() {
  const agent = selectAgent(process.argv[2], process.env)
  const controller = new AbortController()
  const abort = () => controller.abort(new Error('Run interrupted'))
  process.once('SIGINT', abort)
  process.once('SIGTERM', abort)
  try {
    const query = await writeQuery(agent, controller)
    controller.signal.throwIfAborted()
    const report = await verifyQuery(query, controller.signal)
    await mkdir('output', { recursive: true })
    const directory = await mkdtemp('output/' + agent.name + '-')
    await writeFile(directory + '/reconcile.sql', query.bytes)
    await writeFile(directory + '/exceptions.json', JSON.stringify(report, null, 2) + '\n')
    for (const { statement, rows } of report) {
      console.log(statement)
      console.table(rows)
    }
    console.log('Saved verified query and exceptions to', directory)
  } finally {
    process.off('SIGINT', abort)
    process.off('SIGTERM', abort)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
