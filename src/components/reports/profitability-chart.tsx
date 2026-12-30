import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts'

import { ChartContainer, ChartTooltip } from '#/components/ui/chart'
import type { ChartConfig } from '#/components/ui/chart'
import { formatMoney } from '#/lib/format'
import type { ProfitabilityMonthPoint } from '#/types'
import {
  basisLabels,
  basisValues,
  openingValues,
} from '#/components/reports/utils'
import type {
  BasisValues,
  ProfitabilityBasis,
} from '#/components/reports/utils'

export type { ProfitabilityBasis } from '#/components/reports/utils'

const chartConfig = {
  income: { label: 'Доходы', color: 'var(--chart-1)' },
  expense: { label: 'Расходы', color: 'var(--chart-3)' },
  net: { label: 'Сальдо за месяц', color: 'var(--chart-4)' },
  receivablesStart: { label: 'Дебиторка на 1-е', color: 'var(--warning-text)' },
  debt: { label: 'Долг на 1-е', color: 'var(--destructive)' },
  balanceStart: { label: 'Баланс на 1-е', color: 'var(--chart-2)' },
  netStart: { label: 'Остаток на 1-е', color: 'var(--chart-5)' },
} satisfies ChartConfig

const lineKeys = [
  'net',
  'receivablesStart',
  'debt',
  'balanceStart',
  'netStart',
] as const

function lineMark(key: (typeof lineKeys)[number]): SeriesMark {
  return key === 'debt' || key === 'receivablesStart' ? 'line-dashed' : 'line'
}

type ChartDatum = BasisValues &
  ReturnType<typeof openingValues> & {
    label: string
    isForecast: boolean
  }

function compactMoney(value: number) {
  return new Intl.NumberFormat('ru-RU', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

type SeriesMark = 'bar' | 'bar-planned' | 'line' | 'line-dashed'

function SeriesSwatch({ mark, color }: { mark: SeriesMark; color: string }) {
  if (mark === 'line' || mark === 'line-dashed') {
    return (
      <span
        className={`w-4 shrink-0 border-t-2 ${mark === 'line-dashed' ? 'border-dashed' : ''}`}
        style={{ borderColor: color }}
      />
    )
  }
  return (
    <span
      className={`size-2.5 shrink-0 ${mark === 'bar-planned' ? 'opacity-40' : ''}`}
      style={{ backgroundColor: color }}
    />
  )
}

function TooltipRow({
  label,
  value,
  mark,
  color,
  className,
}: {
  label: string
  value: number
  mark: SeriesMark
  color: string
  className?: string
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2 text-muted-foreground">
        <SeriesSwatch mark={mark} color={color} />
        {label}
      </span>
      <span className={`font-mono font-medium tabular-nums ${className ?? ''}`}>
        {formatMoney(value)}
      </span>
    </div>
  )
}

function ReportTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: ChartDatum }[]
}) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload

  return (
    <div className="grid min-w-[12rem] gap-1.5 border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">
        {d.label}
        {d.isForecast ? (
          <span className="text-muted-foreground"> · прогноз</span>
        ) : null}
      </div>
      {(['income', 'expense'] as const).map((key) => {
        const planned = key === 'income' ? d.incomePlanned : d.expensePlanned
        const actual = key === 'income' ? d.incomeActual : d.expenseActual
        return (
          <div key={key}>
            <TooltipRow
              {...chartConfig[key]}
              value={d[key]}
              mark="bar"
              className={key === 'income' ? 'text-accent-text' : undefined}
            />
            {planned > 0 && (
              <div className="text-right text-muted-foreground tabular-nums">
                {formatMoney(actual)} + {formatMoney(planned)} (план)
              </div>
            )}
          </div>
        )
      })}
      {lineKeys.map((key) => (
        <TooltipRow
          key={key}
          {...chartConfig[key]}
          value={d[key]}
          mark={lineMark(key)}
          className={key === 'debt' ? 'text-destructive' : undefined}
        />
      ))}
    </div>
  )
}

function ChartLegend({
  hasPlanned,
  basis,
}: {
  hasPlanned: boolean
  basis: ProfitabilityBasis
}) {
  const items: {
    mark: SeriesMark
    color: string
    label: string
  }[] = [
    { mark: 'bar', ...chartConfig.income },
    { mark: 'bar', ...chartConfig.expense },
    ...(hasPlanned
      ? [
          {
            mark: 'bar-planned' as const,
            color: 'var(--muted-foreground)',
            label: 'План',
          },
        ]
      : []),
    ...lineKeys.map((key) => ({ mark: lineMark(key), ...chartConfig[key] })),
  ]

  return (
    <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <li className="font-medium">{basisLabels[basis]}</li>
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <SeriesSwatch mark={item.mark} color={item.color} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  )
}

export function ProfitabilityChart({
  points,
  basis,
}: {
  points: ProfitabilityMonthPoint[]
  basis: ProfitabilityBasis
}) {
  const data: ChartDatum[] = points.map((point) => {
    const v = basisValues(point, basis)
    return {
      label: point.label,
      ...v,
      ...openingValues(point),
      isForecast: point.isForecast,
    }
  })

  const hasPlanned = data.some(
    (d) => d.incomePlanned > 0 || d.expensePlanned > 0,
  )

  return (
    <>
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[320px] w-full"
      >
        <ComposedChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={compactMoney}
            className="tabular-nums"
          />
          <ChartTooltip content={<ReportTooltip />} />
          {/* Income: realized + forecast (current month only) */}
          <Bar
            dataKey="incomeActual"
            stackId="income"
            fill="var(--color-income)"
            maxBarSize={36}
          />
          <Bar
            dataKey="incomePlanned"
            stackId="income"
            fill="var(--color-income)"
            fillOpacity={0.4}
            maxBarSize={36}
          />
          {/* Expense: realized + forecast (current month only) */}
          <Bar
            dataKey="expenseActual"
            stackId="expense"
            fill="var(--color-expense)"
            maxBarSize={36}
          />
          <Bar
            dataKey="expensePlanned"
            stackId="expense"
            fill="var(--color-expense)"
            fillOpacity={0.4}
            maxBarSize={36}
          />
          {lineKeys.map((key) => (
            <Line
              key={key}
              dataKey={key}
              name={chartConfig[key].label}
              type="monotone"
              stroke={chartConfig[key].color}
              strokeWidth={2}
              strokeDasharray={
                lineMark(key) === 'line-dashed' ? '4 4' : undefined
              }
              dot={false}
            />
          ))}
        </ComposedChart>
      </ChartContainer>
      <ChartLegend basis={basis} hasPlanned={hasPlanned} />
    </>
  )
}
