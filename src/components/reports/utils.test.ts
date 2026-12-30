import { expect, it } from 'vitest'

import { openingObligations } from './utils'

it('reconstructs both opening amounts before activity on the first day', () => {
  const before = new Date(2026, 10, 30)
  const start = new Date(2026, 11, 1)
  const invoice = {
    kind: 'receivable' as const,
    createdAt: before,
    paidAt: null,
    amount: '100.25',
    settlements: [],
  }
  expect(
    openingObligations(
      [
        {
          ...invoice,
          settlements: [
            { amount: '20.55', settledAt: before },
            { amount: '79.70', settledAt: start },
          ],
        },
        { ...invoice, createdAt: start },
        { ...invoice, paidAt: before },
        { ...invoice, kind: 'payable', paidAt: start },
        { ...invoice, settlements: [{ amount: '110', settledAt: before }] },
      ],
      start,
    ),
  ).toEqual({ debt: 100.25, receivablesStart: 79.7 })
})
