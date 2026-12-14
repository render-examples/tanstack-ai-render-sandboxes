# Validation

Tested on December 14, 2026.

| Check | Result |
| --- | --- |
| Local type check and six tests | Passed with Node.js 24.18.0 and Python 3.14.3. Checks cover both provider configurations, both reference statements, missing credentials, a replayed-refund error, and rejection of a write query. |
| Reference SQL on Render | A default `1c-2g` sandbox with outbound network denied and Python 3.11.2 ran the repository’s query runner and reference SQL. Friday and Monday returned the five rows below. The sandbox was terminated after the run. |
| CLI installation on Render | The default image had Node.js 24.22.1 and npm 11.19.1. Both pinned installs completed. The binaries reported `2.1.346 (Claude Code)` and `codex-cli 0.177.4`. |
| End-to-end model runs | Claude Code passed on its first run. Codex passed on its second. Both saved the five expected rows for Friday and Monday. |

## Hosted model runs

On [commit 94dbfaf](https://github.com/render-examples/tanstack-ai-render-sandboxes/commit/94dbfafd53e53bae3b4f0942c206345e1b5fc908), each agent received the Friday fixture. A fresh verifier executed the submitted SQL on Friday and the held-out Monday fixture. The two successful runs produced different SQL and byte-identical `exceptions.json` files.

| Command | Attempt | Agent sandbox | Verifier sandbox | Result |
| --- | ---: | --- | --- | --- |
| `npm start -- claude` | 1 | `sbx-18p4gdcfthoc0916s73c8oodg` | `sbx-18p4gdcfti2s0916s73c8ppu0` | Passed |
| `npm start -- codex` | 1 | `sbx-18p4gdcftho56e07s73e0oe2g` | `sbx-18p4gdcfti2lg1s2s73bqdl00` | Friday failed with `no such table: ledger_events`. The fixture defines `ledger`. |
| `npm start -- codex` | 2 | `sbx-18p4gdcfti9d6e07s73e0q0gg` | `sbx-18p4gdcftikjncjis73eoj990` | Passed with the same prompt and fixtures |

The Render API reported `terminated` for all six sandboxes and `deny-all` for all three verifiers. The SHA-256 digest of the successful reports was `06f4373788010bc08733121ce11487fd9ee01e9cc60fded75f77643c3e6e968a`.

## Reference results

All amounts are integer cents. The delta is the deposited amount minus the expected amount.

| Statement | Payout | Expected | Deposited | Delta |
| --- | --- | ---: | ---: | ---: |
| Friday | p-101 | 9750 | 9500 | -250 |
| Friday | p-102 | 3100 | 0 | -3100 |
| Friday | p-103 | 0 | 700 | 700 |
| Monday | p-200 | 2800 | 3000 | 200 |
| Monday | p-202 | -600 | 0 | 600 |

On Friday, two distinct charges of 5000 cents must both count. On Monday, the duplicate refund event counts once, and two bank transfers of 1500 cents each count separately. Payouts that reconcile exactly are omitted.
