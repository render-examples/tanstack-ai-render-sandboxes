import { createHash } from 'node:crypto'
import type { SandboxHandle } from '@tanstack/ai-sandbox'

export async function readQueryFile(
  fs: Pick<SandboxHandle['fs'], 'lstat' | 'readBytes'>,
  signal: AbortSignal,
) {
  const path = '/workspace/query.sql'
  const stat = await fs.lstat?.(path, { signal })
  if (stat?.type !== 'file') throw new Error('Expected a regular file at ' + path)
  if (stat.size < 1 || stat.size > 32768) throw new Error('Expected query.sql to be 1–32768 bytes.')
  const bytes = await fs.readBytes(path, { signal })
  if (bytes.length !== stat.size) throw new Error('query.sql changed size during download.')
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  console.log('Retrieved query.sql', bytes.length, 'bytes, SHA-256', sha256)
  return { bytes, sha256 }
}
