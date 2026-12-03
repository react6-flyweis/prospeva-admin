"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Panel } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { MONEY_CURRENCIES } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";

const chartConfig = { value: { label: "Value", color: "var(--chart-1, #1f6feb)" } } satisfies ChartConfig;

/** This week's value moved per day, by currency (GET /overview/money-movement), and the mix by type. */
export function MoneyMovementPanel() {
  const [currency, setCurrency] = useState<string>("ALL");
  const res = useApiRead("overview", ["money-movement", currency], () => endpoints.moneyMovement(currency));
  const m = res.data;
  const rows = m ? m.days.map((day, i) => ({ day, value: m.values[i] ?? 0 })) : [];

  return (
    <Panel
      title="Money movement"
      action={
        <ToggleGroup type="single" variant="outline" size="sm" value={currency} onValueChange={(v) => v && setCurrency(v)} aria-label="Currency">
          {MONEY_CURRENCIES.map((c) => (
            <ToggleGroupItem key={c} value={c}>
              {c === "ALL" ? "All" : c}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
    >
      {res.error && !m && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
      {!m && !res.error && <RecordsSkeleton rows={3} label="Loading money movement…" />}
      {m && (
        <div className="chart" style={{ minHeight: 0 }}>
          <div className="chart-total">
            <span>{m.processedLabel}</span>
            <strong>{m.processedValue}</strong>
            <em>{m.change}</em>
          </div>
          <div style={{ flex: 1, display: "grid", gap: 14, alignContent: "center" }}>
            <figure className="m-0">
              <ChartContainer config={chartConfig} className="aspect-auto h-[160px] w-full">
                <BarChart data={rows} margin={{ left: 0, right: 0, top: 4 }} accessibilityLayer>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => v.toLocaleString()} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="var(--color-value)" radius={3} />
                </BarChart>
              </ChartContainer>
              <figcaption className="muted m-0 text-[12px]">Per day, {m.unit}</figcaption>
            </figure>
            {m.mix.map((b) => (
              <div key={b.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                  <span>{b.label}</span>
                  <b>{b.pct}%</b>
                </div>
                <Progress value={b.pct} />
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
