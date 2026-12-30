import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { DataTable } from '#/components/ui/data-table'
import type { ProfitabilityMonthPoint } from '#/types'

import { buildProfitabilityColumns } from './columns'
import { ProfitabilityChart } from './profitability-chart'
import { openingValues } from './utils'

const point: ProfitabilityMonthPoint = {
  month: '2026-12',
  label: 'дек. 2026',
  isForecast: true,
  incomeCash: 100,
  expenseCash: 70,
  netCash: 30,
  incomeAccrual: 200,
  expenseAccrual: 220,
  netAccrual: -20,
  plannedIncomeCash: 10,
  plannedExpenseCash: 5,
  plannedIncomeAccrual: 0,
  plannedExpenseAccrual: 0,
  debt: 50,
  balanceStart: 10,
  receivablesStart: 80,
}

it('renders two monthly equations with independent breakdowns and opening receivables', () => {
  const html = renderToStaticMarkup(
    createElement(DataTable<ProfitabilityMonthPoint>, {
      columns: buildProfitabilityColumns({ months: 6, onSelect: () => {} }),
      data: [point],
      pagination: false,
    }),
  )
  const content = html.replace(/<[^>]+>/g, '')
  expect(content).toContain('Дебиторка на 1-е')
  expect(content).toContain('110,00−75,00=35,00')
  expect(content).toContain('200,00−220,00=-20,00')
  expect(html.match(/aria-label="(Доходы|Расходы|Сальдо) \(/g)).toHaveLength(6)
  expect(html).toContain('>80,00<')
  expect(content).toContain('Долг + Баланс = Остаток на 1-е')
  expect(content).toContain('-50,00+10,00=-40,00')
})

it('uses signed debt and keeps receivables separate from the opening balance', () => {
  expect(openingValues(point)).toEqual({
    receivablesStart: 80,
    debt: -50,
    balanceStart: 10,
    netStart: -40,
  })
  expect(openingValues({ ...point, debt: 0 }).debt).toBe(0)
})

it.each([
  ['cash', 'Факт', true],
  ['accrual', 'Начисления', false],
] as const)(
  'shows the monthly and opening series in the %s legend',
  (basis, title, planned) => {
    const html = renderToStaticMarkup(
      createElement(ProfitabilityChart, { points: [point], basis }),
    )
    const legend = html.slice(html.indexOf('<ul')).replace(/<[^>]+>/g, '')
    expect(legend).toBe(
      title +
        'ДоходыРасходы' +
        (planned ? 'План' : '') +
        'Сальдо за месяцДебиторка на 1-еДолг на 1-еБаланс на 1-еОстаток на 1-е',
    )
  },
)
