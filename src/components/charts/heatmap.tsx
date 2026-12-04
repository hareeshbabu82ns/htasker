"use client";
import { useMemo } from "react";

interface Cell {
  date: string;
  value: number;
  count: number;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function Heatmap({ data, color, format }: { data: Cell[]; color: string; format?: (c: Cell) => string }) {
  const { weeks, max, months } = useMemo(() => {
    const first = data[0];
    const lead = first === undefined ? 0 : (new Date(`${first.date}T00:00:00Z`).getUTCDay() + 6) % 7;
    const padded: (Cell | null)[] = [...Array.from({ length: lead }, () => null), ...data];
    const weeks: (Cell | null)[][] = [];
    for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));
    const max = Math.max(...data.map((d) => (d.count > 0 ? Math.abs(d.value) || d.count : 0)), 1);
    const months: { index: number; label: string }[] = [];
    let last = -1;
    weeks.forEach((w, i) => {
      const firstDay = w.find((c) => c !== null);
      if (firstDay === undefined || firstDay === null) return;
      const m = Number(firstDay.date.slice(5, 7)) - 1;
      if (m !== last) {
        months.push({ index: i, label: MONTHS[m] ?? "" });
        last = m;
      }
    });
    return { weeks, max, months };
  }, [data]);

  const cell = 12;
  const gap = 3;
  const width = weeks.length * (cell + gap);
  return (
    <div className="no-scrollbar overflow-x-auto" dir="rtl">
      <div dir="ltr" className="inline-block">
      <svg width={width + 4} height={7 * (cell + gap) + 18} role="img" aria-label="Activity heatmap">
        {months.map((m) => (
          <text key={`${m.index}-${m.label}`} x={m.index * (cell + gap)} y={10} className="fill-fg-subtle text-[10px]">
            {m.label}
          </text>
        ))}
        {weeks.map((w, wi) =>
          w.map((c, di) => {
            if (c === null) return null;
            const intensity = c.count === 0 ? 0 : 0.25 + 0.75 * Math.min(1, (Math.abs(c.value) || c.count) / max);
            return (
              <rect
                key={c.date}
                x={wi * (cell + gap)}
                y={18 + di * (cell + gap)}
                width={cell}
                height={cell}
                rx={3.5}
                fill={c.count === 0 ? "var(--input)" : color}
                fillOpacity={c.count === 0 ? 1 : intensity}
                stroke={c.count === 0 ? "var(--line)" : "none"}
              >
                <title>{format !== undefined ? format(c) : `${c.date}: ${c.count} entries`}</title>
              </rect>
            );
          }),
        )}
      </svg>
      </div>
    </div>
  );
}
