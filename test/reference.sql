WITH events AS (
  SELECT DISTINCT event_id, payout_id, kind, amount_cents FROM ledger
), totals AS (
  SELECT payout_id,
         CASE kind WHEN 'charge' THEN amount_cents ELSE -amount_cents END AS expected,
         0 AS deposited
  FROM events
  UNION ALL
  SELECT payout_id, 0, amount_cents FROM bank
)
SELECT payout_id, SUM(expected) AS expected_cents, SUM(deposited) AS deposited_cents,
       SUM(deposited) - SUM(expected) AS delta_cents
FROM totals
GROUP BY payout_id
HAVING SUM(expected) <> SUM(deposited)
ORDER BY payout_id;
