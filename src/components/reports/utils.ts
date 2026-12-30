import type { Invoice, Settlement } from '#/db/types'
import { fromMoneyCents, toMoneyCents } from '#/lib/invoice-payment'
import type { ProfitabilityMonthPoint } from '#/types'

export type ProfitabilityBasis = 'cash' | 'accrual'

export const basisLabels = { cash: 'Факт', accrual: 'Начисления' }

export function openingValues(point: ProfitabilityMonthPoint) {
  return {
    receivablesStart: point.receivablesStart,
    debt: point.debt ? -point.debt : 0,
    balanceStart: point.balanceStart,
    netStart: point.balanceStart - point.debt,
  }
}

export type BasisValues = {
  incomeActual: number
  expenseActual: number
  incomePlanned: number
  expensePlanned: number
  /** Realized + forecast. */
  income: number
  expense: number
  net: number
}

/** Resolve a month point to displayed values for the chosen basis (cash/accrual),
 * folding the current-month forecast into the totals. */
export function basisValues(
  point: ProfitabilityMonthPoint,
  basis: ProfitabilityBasis,
): BasisValues {
  const incomeActual = basis === 'cash' ? point.incomeCash : point.incomeAccrual
  const expenseActual =
    basis === 'cash' ? point.expenseCash : point.expenseAccrual
  const incomePlanned =
    basis === 'cash' ? point.plannedIncomeCash : point.plannedIncomeAccrual
  const expensePlanned =
    basis === 'cash' ? point.plannedExpenseCash : point.plannedExpenseAccrual

  const income = incomeActual + incomePlanned
  const expense = expenseActual + expensePlanned

  return {
    incomeActual,
    expenseActual,
    incomePlanned,
    expensePlanned,
    income,
    expense,
    net: income - expense,
  }
}

type ReportInvoice = Pick<
  Invoice,
  'kind' | 'amount' | 'createdAt' | 'paidAt'
> & {
  settlements: Pick<Settlement, 'amount' | 'settledAt'>[]
}

// Opening amounts exclude all activity on the first day itself.
export function openingObligations(invoices: ReportInvoice[], at: Date) {
  const cents = { payable: 0, receivable: 0 }
  for (const inv of invoices) {
    if (inv.createdAt >= at || (inv.paidAt && inv.paidAt < at)) continue
    let outstanding = toMoneyCents(inv.amount)
    for (const payment of inv.settlements) {
      if (payment.settledAt < at) outstanding -= toMoneyCents(payment.amount)
    }
    cents[inv.kind] += Math.max(0, outstanding)
  }
  return {
    debt: fromMoneyCents(cents.payable),
    receivablesStart: fromMoneyCents(cents.receivable),
  }
}
