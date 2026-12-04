import { useId } from "react";

function smoothPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  let d = `M ${points[0]?.[0]} ${points[0]?.[1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1] ?? [0, 0];
    const [x1, y1] = points[i] ?? [0, 0];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

export function Sparkline({ data, color, height = 40, className }: { data: number[]; color: string; height?: number; className?: string }) {
  const id = useId();
  const w = 200;
  const max = Math.max(...data, 0);
  // Zero-anchored for additive data; data-range for measurements (all values positive).
  const min = data.length > 0 && Math.min(...data) > 0 ? Math.min(...data) * 0.98 : Math.min(...data, 0);
  const span = max - min || 1;
  const pts: [number, number][] = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * w, height - 3 - ((v - min) / span) * (height - 8)]);
  const line = smoothPath(pts);
  const area = `${line} L ${w} ${height} L 0 ${height} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={className} style={{ height }} aria-hidden="true">
      <defs>
        <linearGradient id={`sg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
