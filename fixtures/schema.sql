CREATE TABLE ledger (
  event_id TEXT NOT NULL,
  payout_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('charge', 'refund', 'fee')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0)
);

CREATE TABLE bank (
  transfer_id TEXT PRIMARY KEY,
  payout_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL
);
