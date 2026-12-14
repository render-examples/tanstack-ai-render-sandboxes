import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { readQueryFile } from '../src/query-file.ts'

const signal = new AbortController().signal

test('downloads query.sql without changing UTF-8 bytes, CRLFs, or trailing whitespace', async () => {
  const bytes = Buffer.from('-- café\r\nSELECT 1;  \r\n')
  const file = await readQueryFile(
    {
      lstat: async () => ({ type: 'file', mode: 0o644, size: bytes.length }),
      readBytes: async (path) => {
        assert.equal(path, '/workspace/query.sql')
        return bytes
      },
    },
    signal,
  )
  assert.deepEqual(file.bytes, bytes)
  assert.equal(file.sha256, createHash('sha256').update(bytes).digest('hex'))
})

test('a missing file or symlink cannot supply the verifier query', async () => {
  for (const stat of [undefined, { type: 'symlink' as const, mode: 0o777 }]) {
    await assert.rejects(
      readQueryFile(
        {
          lstat: async () => stat,
          readBytes: async () => assert.fail('Unexpected download'),
        },
        signal,
      ),
      /Expected a regular file/,
    )
  }
})
