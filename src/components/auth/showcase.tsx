import { Activity, Fuel, Timer, Wallet } from "lucide-react";

const cards = [
  { icon: Timer, label: "Deep work", value: "4h 12m", color: "#8b70ff", bars: [30, 55, 40, 70, 62, 85, 74] },
  { icon: Wallet, label: "Coffee", value: "$18.40", color: "#f5a524", bars: [40, 20, 60, 30, 50, 25, 45] },
  { icon: Activity, label: "Steps", value: "9,824", color: "#22c3a6", bars: [50, 65, 45, 80, 70, 90, 95] },
  { icon: Fuel, label: "Fuel economy", value: "16.4 km/L", color: "#f97316", bars: [60, 62, 58, 66, 70, 68, 72] },
];

export function AuthShowcase() {
  return (
    <div className="relative hidden overflow-hidden border-l border-line lg:block">
      <div className="absolute inset-0" style={{ background: "radial-gradient(800px 500px at 70% 20%, rgb(139 112 255 / 0.35), transparent 60%), radial-gradient(600px 400px at 20% 90%, rgb(56 211 242 / 0.2), transparent 60%)" }} />
      <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(var(--fg)_1px,transparent_1px),linear-gradient(90deg,var(--fg)_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="relative flex h-full flex-col justify-center px-14 py-16 xl:px-20">
        <h2 className="text-gradient max-w-lg text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Track anything. See everything.</h2>
        <p className="mt-4 max-w-md text-lg text-fg-muted">Time, money, habits, measurements, moods and fuel — beautifully charted, with your own custom properties.</p>
        <div className="mt-12 grid max-w-xl grid-cols-2 gap-4">
          {cards.map((c, i) => (
            <div key={c.label} className="glass animate-fade-up rounded-3xl border border-line p-5 shadow-pop" style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(140deg, ${c.color}, color-mix(in oklab, ${c.color} 60%, #000))` }}>
                  <c.icon className="size-5" />
                </span>
                <span className="text-sm text-fg-muted">{c.label}</span>
              </div>
              <div className="mt-4 text-2xl font-semibold tracking-tight tabular">{c.value}</div>
              <div className="mt-4 flex h-12 items-end gap-1.5">
                {c.bars.map((h, j) => (
                  <span key={j} className="flex-1 rounded-md" style={{ height: `${h}%`, background: c.color, opacity: j === c.bars.length - 1 ? 1 : 0.35 + j * 0.06 }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
