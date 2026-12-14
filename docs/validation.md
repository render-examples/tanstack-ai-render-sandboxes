# Validation

Tested on December 14, 2026.

| Check | Result |
| --- | --- |
| Local type check and six tests | Passed with Node.js 24.18.0 and Python 3.14.3. Checks cover both provider configurations, both reference statements, missing credentials, a replayed-refund error, and rejection of a write query. |
| Reference SQL on Render | A default `1c-2g` sandbox with outbound network denied and Python 3.11.2 ran the repository’s query runner and reference SQL. Friday and Monday returned the five rows below. The sandbox was terminated after the run. |
| CLI installation on Render | The default image had Node.js 24.22.1 and npm 11.19.1. Both pinned installs completed. The binaries reported `2.1.346 (Claude Code)` and `codex-cli 0.177.4`. |
| End-to-end model runs | Pending. The Render CLI profile authenticated for the sandbox checks. No model calls were made, so the generated SQL, SDK-driven lifecycle, and artifact-writing paths still need a live run with each provider. |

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
