# Run Claude Code or Codex in Render Sandboxes with TanStack AI

Use [TanStack AI](https://tanstack.com/ai/latest/docs/sandbox/overview) to run Claude Code or Codex inside a [Render sandbox](https://render.com/docs/sandboxes) from a TypeScript app. The agent reads a sample payout ledger and bank statement, then writes a SQLite query to find deposits that don’t match the ledger.

Your app downloads the SQL file and runs it in a fresh sandbox against both the original statement and a second one the agent hasn’t seen. When the checks pass, you get the verified query and a JSON report of the discrepancies.

## Prerequisites

- Git and [Node.js 24 or later](https://nodejs.org/en/download) with npm. The example installs the agent CLI inside the sandbox.
- A Render workspace ID and an API key. Find the ID at the top of your workspace’s **Settings** page. For a scoped key, grant **Read & write** for **Sandbox lifecycle and snapshots** and **Execute** for **Sandbox execution and file transfer**. [Render API key scopes](https://render.com/docs/api-keys#sandboxes)
- An [Anthropic API key](https://console.anthropic.com/settings/keys) for Claude Code or an [OpenAI API key](https://platform.openai.com/api-keys) for Codex. You need only the key for the agent you choose.

Each full run uses two [billable Render sandboxes](https://render.com/docs/sandboxes-limits) and makes paid calls to your model provider. Both statements contain synthetic data.

## Prompts for your coding agent

### Run the example

```md
Follow https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/main/docs/guide.md to run the TypeScript example at https://github.com/render-examples/tanstack-ai-render-sandboxes. Ask which agent I want, Claude Code or Codex, if I haven’t specified one. Have me set the keys locally. Confirm one paid agent run and the two Render sandboxes before starting. Check that the saved report has three Friday exceptions and two Monday exceptions, including a 250-cent shortfall for p-101. Check that the retrieved and verifier SHA-256 digests match. Show me where the verified SQL and JSON were saved. If verification fails, report the error before retrying.
```

### Adapt it to your app

```md
Use https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/main/docs/guide.md and the TypeScript example at https://github.com/render-examples/tanstack-ai-render-sandboxes to add a payout reconciliation report to my app. Find the entry point that imports ledger events and bank transfers. Ask me which agent to use. Retrieve the agent’s query.sql file and verify its digest before executing it in a separate Render sandbox. Exercise the app’s entry point with the example’s synthetic statements and show that the report flags the 250-cent shortfall for p-101 and the 200-cent surplus for p-200. Have me set credentials locally and confirm paid calls before running them.
```

## Setting up the example

Clone the [example repository](https://github.com/render-examples/tanstack-ai-render-sandboxes) and install its locked dependencies. The repository includes the TanStack Render adapter.

```shell
git clone https://github.com/render-examples/tanstack-ai-render-sandboxes.git
cd tanstack-ai-render-sandboxes
npm ci --ignore-scripts
cp .env.example .env
chmod 600 .env
```

In `.env`, set `RENDER_API_KEY` and `RENDER_WORKSPACE_ID`. The workspace ID starts with `tea-`. The host app uses these values to create and terminate both sandboxes.

## Running the reconciliation

Choose one agent. Both read the same files and receive the same instructions. Run the command from the repository root.

### Claude Code

Set `ANTHROPIC_API_KEY` in `.env` and run the following command.

```shell
npm start -- claude
```

The example installs Claude Code in the agent sandbox and selects its `sonnet` model alias. [TanStack Claude Code adapter](https://tanstack.com/ai/latest/docs/adapters/claude-code)

### Codex

Set `OPENAI_API_KEY` in `.env` and run the following command.

```shell
npm start -- codex
```

The example installs the Codex CLI in the agent sandbox and selects `gpt-6.3-astra`. It passes your OpenAI key to the sandbox as `CODEX_API_KEY`. [TanStack Codex adapter](https://tanstack.com/ai/latest/docs/adapters/codex)

Look for `Retrieved query.sql` and `Verifier query.sql SHA-256` in the output. The two hashes should match for your run. After executing that file, the app prints `Verified friday with 3 exceptions` and `Verified monday with 2 exceptions`, followed by the rows below. All amounts are in cents.

| Statement | Payout | Expected | Deposited | Delta |
| --- | --- | ---: | ---: | ---: |
| Friday | p-101 | 9750 | 9500 | -250 |
| Friday | p-102 | 3100 | 0 | -3100 |
| Friday | p-103 | 0 | 700 | 700 |
| Monday | p-200 | 2800 | 3000 | 200 |
| Monday | p-202 | -600 | 0 | 600 |

For `p-101`, two deposits total $95.00 against an expected $97.50. The `-250` delta is the $2.50 shortfall.

Open the directory printed after `Saved verified query and exceptions to`. It contains `reconcile.sql`, a byte-for-byte copy of the agent’s `query.sql`, and `exceptions.json`, the checked rows. Each successful run gets its own directory. The SQL can vary between runs.

## Connecting TanStack AI to Render

When you run `npm start -- claude`, TanStack AI uses its Claude Code adapter. Running `npm start -- codex` selects its Codex adapter. In both cases, the app installs the agent’s CLI inside the Render sandbox during workspace setup. [See the configuration for each agent](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/providers.ts)

Both agents start with the same workspace. In the excerpt below, `files` contains the SQLite schema, Friday’s statement, and the Python script that tests a query against it. [Full agent source](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/agent.ts)

`src/agent.ts`

```typescript
import { renderSandbox } from '@tanstack/ai-sandbox-render'

// Inside writeQuery()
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
```

The prompt asks the agent to count each ledger event ID once, subtract refunds and fees, and sum every bank transfer. It tells the agent to save one SQL statement in `/workspace/query.sql` and test it on Friday’s data. Both agents receive that prompt through the same `chat()` call. [Agent source](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/agent.ts)

The app assigns the turn a thread ID and run ID. After the turn finishes, it uses those IDs to retrieve the existing sandbox. The `try` block waits for the file download before `finally` terminates the sandbox.

`src/agent.ts`

```typescript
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
```

`readQueryFile()` checks that the path is a regular file between 1 and 32,768 bytes, downloads it with `fs.readBytes()`, and calculates its SHA-256 digest. If the agent only describes a query in chat, the missing file causes the run to fail. [File retrieval](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/query-file.ts)

## Verifying the generated SQL

The verifier creates a fresh sandbox with outbound network access denied and no model key. [Verifier source](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/verify.ts)

`src/verify.ts`

```typescript
const verifier = await renderSandbox({ timeoutSeconds: 180 }).create({
  policy: { capabilities: { network: 'deny' } },
  signal,
})
```

The app uploads the downloaded bytes to the verifier and compares the SHA-256 digest on disk with the digest it calculated on retrieval. A mismatch stops the run before SQLite executes the file.

`src/verify.ts`

```typescript
await verifier.fs.write('/workspace/query.sql', query.bytes, { signal })
const digest = await verifier.process.exec('sha256sum /workspace/query.sql', { signal })
if (digest.exitCode !== 0 || digest.stdout.split(/\s+/)[0] !== query.sha256) {
  throw new Error('Verifier query.sql does not match the downloaded file.')
}
console.log('Verifier query.sql SHA-256', query.sha256)
```

Monday’s payout `p-200` tests two rules at once. The $10 refund appears twice with the same event ID, so the query should subtract it once. Two $15 deposits have different transfer IDs, so it should count both. After the $2 fee, the ledger expects $28 and the bank deposited $30. [Monday’s statement](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/fixtures/monday.sql)

The Python runner executes the query in a read-only SQLite connection after loading each statement. The host compares every returned row with the [expected results](https://github.com/render-examples/tanstack-ai-render-sandboxes/blob/d4db672161fdee8beca1df7d618499a0bcf8a736/src/statements.ts) before saving anything. The app saves the downloaded bytes as `reconcile.sql` and the checked rows as `exceptions.json`. The verifier terminates its sandbox in a `finally` block, including when a check fails.

## Troubleshooting

<details>
<summary>Why did the run stop with <code>Expected a regular file at /workspace/query.sql</code>?</summary>

The agent must leave a regular file at that exact path. Check the prompt in `src/agent.ts` if you changed the filename or asked the agent to return SQL in its reply. Run the same command again and look for `Retrieved query.sql` before the verification sandbox starts.

</details>

<details>
<summary>Why did Friday fail with <code>no such table: ledger_events</code>?</summary>

The query used an invented table name. Check the two table names in `fixtures/schema.sql`, `ledger` and `bank`. Run the same agent command again to generate a fresh query. If the error repeats, name both tables explicitly in the prompt in `src/agent.ts`. A successful run prints both statements and the output directory.

</details>

<details>
<summary>Why does the app reject my key after I set it in <code>.env</code>?</summary>

An exported shell variable overrides the matching entry in `.env`. For a Render authentication error, run `unset RENDER_API_KEY` in that terminal if you intend to use the file’s value. For a model authentication error, do the same for `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. Rerun the same command from the directory containing `.env`.

</details>

<details>
<summary>How do I clean up after an interrupted run?</summary>

Check the printed sandbox IDs in the Render Dashboard. If either sandbox is still active, terminate it. The example sets a ten-minute runtime limit for the agent and three minutes for verification. [Terminating a sandbox](https://render.com/docs/sandboxes-creating#terminating-a-sandbox)

</details>

## Going further

Try a statement in which a missing deposit arrives. In `fixtures/friday.sql`, append this transfer.

`fixtures/friday.sql`

```sql
INSERT INTO bank VALUES ('tr-5', 'p-102', 3100);
```

The ledger already expects 3100 cents for `p-102`, so that payout now balances. Remove only the `p-102` row from the expected Friday results in `src/statements.ts`. Run your chosen agent again. Friday should now have two exceptions, `p-101` and `p-103`, and Monday should still have two.
