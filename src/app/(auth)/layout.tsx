import { LogoMark } from "@/components/app/logo";
import { AuthShowcase } from "@/components/auth/showcase";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="pt-safe pb-safe flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[17px] font-semibold tracking-tight">HTracker</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px] animate-fade-up">{children}</div>
        </div>
        <p className="text-center text-xs text-fg-subtle">Your data, your server. Private by design.</p>
      </div>
      <AuthShowcase />
    </div>
  );
}
