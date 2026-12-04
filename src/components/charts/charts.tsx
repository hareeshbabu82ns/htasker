"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useId } from "react";

type Datum = Record<string, string | number | null>;

interface TipProps {
  active?: boolean;
  payload?: readonly { dataKey?: unknown; value?: unknown; color?: string; name?: unknown }[];
  label?: unknown;
}

function ChartTooltip({ active, payload, label, format, labelFormat }: TipProps & { format: (v: number) => string; labelFormat?: (l: string) => string }) {
  if (active !== true || payload === undefined || payload.length === 0) return null;
  return (
    <div className="glass rounded-xl border border-line px-3 py-2 shadow-pop">
      <div className="text-[11px] font-medium text-fg-subtle">{labelFormat !== undefined ? labelFormat(String(label)) : String(label)}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="mt-0.5 flex items-center gap-2 text-sm font-semibold tabular">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {payload.length > 1 ? <span className="font-normal text-fg-muted">{String(p.name)}</span> : null}
          {p.value === null || p.value === undefined ? "—" : format(Number(p.value))}
        </div>
      ))}
    </div>
  );
}

const axis = { tick: { fill: "var(--fg-subtle)", fontSize: 11 }, tickLine: false, axisLine: false } as const;

interface BaseProps {
  data: Datum[];
  xKey: string;
  color: string;
  height?: number;
  format: (v: number) => string;
  xFormat?: (v: string) => string;
  labelFormat?: (v: string) => string;
}

export function AreaTrend({ data, xKey, yKey, color, height = 260, format, xFormat, labelFormat, fitDomain = false }: BaseProps & { yKey: string; fitDomain?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id={`a-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 6" />
        <XAxis dataKey={xKey} {...axis} tickFormatter={xFormat} minTickGap={24} />
        <YAxis {...axis} width={56} tickFormatter={(v: number) => format(v)} domain={fitDomain ? ["auto", "auto"] : [0, "auto"]} />
        <Tooltip cursor={{ stroke: color, strokeOpacity: 0.3, strokeWidth: 1.5 }} content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} format={format} labelFormat={labelFormat} />} />
        <Area type="monotone" connectNulls dataKey={yKey} stroke={color} strokeWidth={2.5} fill={`url(#a-${id})`} baseValue="dataMin" activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--bg-elevated)" }} animationDuration={900} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars({ data, xKey, yKey, color, height = 260, format, xFormat, labelFormat, highlightLast = true }: BaseProps & { yKey: string; highlightLast?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id={`b-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={1} />
            <stop offset="100%" stopColor={color} stopOpacity={0.55} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 6" />
        <XAxis dataKey={xKey} {...axis} tickFormatter={xFormat} minTickGap={16} />
        <YAxis {...axis} width={56} tickFormatter={(v: number) => format(v)} />
        <Tooltip cursor={{ fill: "var(--input)", radius: 8 }} content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} format={format} labelFormat={labelFormat} />} />
        <Bar dataKey={yKey} radius={[6, 6, 2, 2]} maxBarSize={36} animationDuration={800}>
          {data.map((d, i) => (
            <Cell key={String(d[xKey])} fill={`url(#b-${id})`} fillOpacity={highlightLast && i !== data.length - 1 ? 0.75 : 1} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MultiLine({ data, xKey, series, height = 300, format, xFormat, labelFormat }: Omit<BaseProps, "color"> & { series: { key: string; name: string; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 6" />
        <XAxis dataKey={xKey} {...axis} tickFormatter={xFormat} minTickGap={24} />
        <YAxis {...axis} width={56} tickFormatter={(v: number) => format(v)} />
        <Tooltip content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} format={format} labelFormat={labelFormat} />} />
        {series.map((s) => (
          <Line key={s.key} type="monotone" connectNulls dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} animationDuration={900} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function shortDate(key: string, bucket: "day" | "week" | "month" = "day"): string {
  const d = new Date(`${key}T00:00:00Z`);
  if (bucket === "month") return d.toLocaleDateString(undefined, { month: "short", year: "2-digit", timeZone: "UTC" });
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

export function longDate(key: string, bucket: "day" | "week" | "month" = "day"): string {
  const d = new Date(`${key}T00:00:00Z`);
  if (bucket === "month") return d.toLocaleDateString(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
  const s = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  return bucket === "week" ? `Week of ${s}` : s;
}
