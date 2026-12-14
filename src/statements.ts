import { deepStrictEqual } from 'node:assert'
import { readFile } from 'node:fs/promises'

export function fixture(name: string) {
  return readFile(new URL('../fixtures/' + name, import.meta.url), 'utf8')
}

const expected = {
  friday: [
    { payout_id: 'p-101', expected_cents: 9750, deposited_cents: 9500, delta_cents: -250 },
    { payout_id: 'p-102', expected_cents: 3100, deposited_cents: 0, delta_cents: -3100 },
    { payout_id: 'p-103', expected_cents: 0, deposited_cents: 700, delta_cents: 700 },
  ],
  monday: [
    { payout_id: 'p-200', expected_cents: 2800, deposited_cents: 3000, delta_cents: 200 },
    { payout_id: 'p-202', expected_cents: -600, deposited_cents: 0, delta_cents: 600 },
  ],
}

export type Statement = keyof typeof expected

export function checkReport(statement: Statement, output: string) {
  const rows = JSON.parse(output)
  deepStrictEqual(rows, expected[statement], 'Incorrect reconciliation for ' + statement)
  return expected[statement]
}
