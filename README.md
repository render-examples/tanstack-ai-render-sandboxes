# Reconcile Payouts with TanStack AI and Render Sandboxes

Run Claude Code or Codex in a Render sandbox from a TypeScript app using TanStack AI. The agent writes a SQLite query to reconcile a sample payout ledger with bank deposits. The app retrieves the SQL file and verifies it against a second statement in a fresh sandbox before saving the query and a JSON report.

[Follow the guide](docs/guide.md) for a walkthrough with either agent, the expected payouts, and an exercise that changes Friday’s statement.

## Run the example

Use Node.js 24 or later and npm. You need a Render workspace with Sandboxes access and an API key for the agent you choose. A full run uses two short-lived Render sandboxes and calls one model provider. [Render Sandboxes setup](https://render.com/docs/sandboxes#2-set-up-credentials)

```sh
git clone https://github.com/render-examples/tanstack-ai-render-sandboxes.git
cd tanstack-ai-render-sandboxes
npm ci --ignore-scripts
cp .env.example .env
chmod 600 .env
```

Set `RENDER_API_KEY` and `RENDER_WORKSPACE_ID` in `.env`. The workspace ID starts with `tea-`. Add the model key for **one** row and run its command from the repo root. An exported shell variable takes precedence over the same name in `.env`.

| Agent | Model | Key | Command |
| --- | --- | --- | --- |
| Anthropic Claude Code | `sonnet` | `ANTHROPIC_API_KEY` | `npm start -- claude` |
| OpenAI Codex | `gpt-6.3-astra` | `OPENAI_API_KEY` | `npm start -- codex` |

Look for three exceptions on Friday and two on Monday. A negative delta means the bank deposited less than the ledger expected. Each successful run prints its own `output/<agent>-*/` directory with `reconcile.sql` and `exceptions.json`.

## How the integration works

- [Provider selection](src/providers.ts) picks a TanStack harness adapter and installs its CLI in the agent sandbox. The host uses the Render credentials to provision sandboxes.
- [The agent](src/agent.ts) passes a workspace and the Render provider to `withSandbox()`. Both harnesses receive the same prompt and Friday fixture. The app downloads the final file with `fs.readBytes()` and terminates the agent sandbox in a `finally` block.
- [The verifier](src/verify.ts) starts a separate sandbox with outbound network access denied and no model key. It checks the generated query against both statements, then terminates the sandbox. If a run is interrupted, check the sandbox IDs in Render. The configured runtime limits are ten minutes for the agent and three for verification.

## Development

Run `npm test` with Python 3 on your PATH to type-check the app and check the reconciliation rules locally without credentials. To inspect Friday’s report with the checked-in reference query:

```sh
python3 fixtures/run_query.py fixtures/schema.sql fixtures/friday.sql test/reference.sql
```

See the [validation results](docs/validation.md) for what has run on Render. The example uses a [packaged copy of the merged Render adapter](vendor/README.md).
