import type { ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'

import { DataTableColumnHeader } from '#/components/ui/data-table'
import { formatMoney } from '#/lib/format'
import { cn } from '#/lib/utils'
import type { ProfitabilityMonthPoint } from '#/types'

import { basisLabels, basisValues, openingValues } from './utils'
import type { ReportBreakdownSelection } from './breakdown-sheet'

function Money({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>
      {formatMoney(value)}
    </span>
  )
}

function Equation({
  left,
  operator,
  right,
  result,
}: {
  left: ReactNode
  operator: '−' | '+'
  right: ReactNode
  result: ReactNode
}) {
  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
      {left}
      <span className="text-muted-foreground">{operator}</span>
      {right}
      <span className="text-muted-foreground">=</span>
      <span className="min-w-[11ch] text-right font-medium">{result}</span>
    </div>
  )
}

type Variant = 'income' | 'expense' | 'net' | 'debt'

function variantClass(variant: Variant, value: number) {
  if (variant === 'income') return 'text-accent-text'
  if (variant === 'debt') return value < 0 ? 'text-destructive' : undefined
  if (variant === 'net') {
    return value > 0 ? 'text-accent-text' : undefined
  }
  return undefined
}

export type ProfitabilityColumnsOptions = {
  months: ReportBreakdownSelection['months']
  onSelect?: (selection: ReportBreakdownSelection) => void
}

export function buildProfitabilityColumns({
  months,
  onSelect,
}: ProfitabilityColumnsOptions): ColumnDef<ProfitabilityMonthPoint, unknown>[] {
  function resultColumn(
    basis: ReportBreakdownSelection['basis'],
    title: string,
  ): ColumnDef<ProfitabilityMonthPoint, unknown> {
    return {
      id: basis,
      accessorFn: (point) => basisValues(point, basis).net,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={`${title} · доходы − расходы = сальдо`}
          className="w-full justify-end"
        />
      ),
      cell: ({ row }) => {
        const point = row.original
        const values = basisValues(point, basis)
        function figure(kind: ReportBreakdownSelection['kind'], name: string) {
          const value = values[kind]
          const label = `${name} (${title}) · ${point.label}`
          const money = (
            <Money value={value} className={variantClass(kind, value)} />
          )
          if (!onSelect) return money
          return (
            <button
              type="button"
              title={label}
              aria-label={`${label}, ${formatMoney(value)}`}
              className="cursor-pointer underline-offset-2 hover:underline focus-visible:underline"
              onClick={() =>
                onSelect({
                  basis,
                  kind,
                  month: point.month,
                  months,
                  label,
                  expectedTotal: value,
                })
              }
            >
              {money}
            </button>
          )
        }
        return (
          <Equation
            left={figure('income', 'Доходы')}
            operator="−"
            right={figure('expense', 'Расходы')}
            result={figure('net', 'Сальдо')}
          />
        )
      },
    }
  }

  return [
    {
      id: 'month',
      accessorFn: (row) => row.month,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Месяц" />
      ),
      cell: ({ row }) => (
        <span className="whitespace-nowrap font-medium">
          {row.original.label}
          {row.original.isForecast ? (
            <span className="text-muted-foreground"> · прогноз</span>
          ) : null}
        </span>
      ),
    },
    resultColumn('cash', basisLabels.cash),
    resultColumn('accrual', basisLabels.accrual),
    {
      accessorKey: 'receivablesStart',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title="Дебиторка на 1-е"
          className="w-full justify-end"
        />
      ),
      cell: ({ getValue }) => {
        const value = getValue<number>()
        return (
          <div className="text-right">
            <Money value={value} className={variantClass('net', value)} />
          </div>
        )
      },
    },
    {
      id: 'netStart',
      accessorFn: (p) => openingValues(p).netStart,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title="Долг + Баланс = Остаток на 1-е"
          className="w-full justify-end"
        />
      ),
      cell: ({ row, getValue }) => {
        const { debt, balanceStart } = openingValues(row.original)
        const net = getValue<number>()
        return (
          <Equation
            left={<Money value={debt} className={variantClass('debt', debt)} />}
            operator="+"
            right={
              <Money
                value={balanceStart}
                className={variantClass('net', balanceStart)}
              />
            }
            result={<Money value={net} className={variantClass('net', net)} />}
          />
        )
      },
    },
  ]
}
