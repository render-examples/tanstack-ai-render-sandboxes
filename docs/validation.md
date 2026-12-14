# Validation

Tested on December 14, 2026.

| Check | Result |
| --- | --- |
| Local type check and eight tests | Passed with Node.js 24.18.0 and Python 3.14.3. Checks cover both provider configurations, both reference statements, missing credentials, a replayed-refund error, rejection of a write query, byte preservation, and refusal of missing files and symlinks. |
| Reference SQL on Render | A default `1c-2g` sandbox with outbound network denied and Python 3.11.2 ran the repository’s query runner and reference SQL. Friday and Monday returned the five rows below. The sandbox was terminated after the run. |
| CLI installation on Render | The default image had Node.js 24.22.1 and npm 11.19.1. Both pinned installs completed. The binaries reported `2.1.346 (Claude Code)` and `codex-cli 0.177.4`. |
| End-to-end model runs | Claude Code (Sonnet) and Codex (GPT-6.3 Astra) each passed on the first attempt at the guide revision. Both produced the same five verified rows. |

## Runs used in the guide

Both commands passed on their first run with the file handoff at [revision d4db672](https://github.com/render-examples/tanstack-ai-render-sandboxes/commit/d4db672161fdee8beca1df7d618499a0bcf8a736). Each agent wrote `/workspace/query.sql`. For each run the SHA-256 digest matched in three places: the byte buffer retrieved from the agent sandbox, the file inside the verifier, and the saved `reconcile.sql`.

| Command | Model | SQL bytes | SHA-256 |
| --- | --- | ---: | --- |
| `npm start -- claude` | `sonnet` | 952 | `ddaaf796b44060f07f7e11faf6f968327115459c9e73266612861e9880346c83` |
| `npm start -- codex` | `gpt-6.3-astra` | 576 | `c01261ad89d1e5e8072ed52f8d18de62e884e001a7311bcf155dd862c000a81f` |

| Agent | Agent sandbox | Verifier sandbox |
| --- | --- | --- |
| Claude Code | `sbx-18p4gdcfufsmgekts73eejpmg` | `sbx-18p4gdcfug756e07s73e40gig` |
| Codex | `sbx-18p4gdcfuft29lscs73a7dhrg` | `sbx-18p4gdcfug8bncjis73ergeo0` |

Each verifier returned three Friday exceptions and two Monday exceptions. Both saved reports had SHA-256 `06f4373788010bc08733121ce11487fd9ee01e9cc60fded75f77643c3e6e968a`. Render confirmed that both verifiers had outbound network access denied and all four sandboxes terminated. In a separate check using the guide’s extra 3100-cent deposit, both saved queries returned only `p-101` and `p-103` for Friday.

## Earlier runs with SQL returned in chat

Both commands ran on [revision 481592a](https://github.com/render-examples/tanstack-ai-render-sandboxes/commit/481592a7cc31e33957b5a1f328ecdec95cbd0c1f). Each verifier checked Friday and Monday. The reports were byte-identical and matched the reference results below.

| Command | Model | Agent sandbox | Verifier sandbox |
| --- | --- | --- | --- |
| `npm start -- claude` | `sonnet` | `sbx-18p4gdcftl7qvcj2c73edrqmg` | `sbx-18p4gdcftlgjl550s73acgl50` |
| `npm start -- codex` | `gpt-6.3-astra` | `sbx-18p4gdcftkl0473hc73drdrng` | `sbx-18p4gdcftku3ncjis73eoptqg` |

Render confirmed that both verifiers had outbound network access denied and all four sandboxes terminated. With the extra 3100-cent deposit from the guide’s extension, both saved queries returned only `p-101` and `p-103` for Friday.

## Earlier runs with the original Codex default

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
