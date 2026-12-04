"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Database, KeyRound, ShieldCheck, Shield, UserRound } from "lucide-react";
import { PageHeader } from "@/components/app/shell";
import { useShell } from "@/components/app/shell-context";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/settings", label: "Profile", icon: UserRound },
  { href: "/settings/security", label: "Security", icon: ShieldCheck },
  { href: "/settings/api", label: "API keys", icon: KeyRound },
  { href: "/settings/data", label: "Import & export", icon: Database },
  { href: "/settings/admin", label: "Administration", icon: Shield, admin: true },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useShell();
  const tabs = TABS.filter((t) => t.admin !== true || user.role === "admin");
  return (
    <>
      <PageHeader title="Settings" description="Manage your account, security, integrations and data." />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-10">
        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" aria-label="Settings">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("relative flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors", active ? "text-fg" : "text-fg-muted hover:text-fg")}>
                {active ? <motion.span layoutId="settings-tab" className="absolute inset-0 rounded-xl bg-input ring-1 ring-line" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} /> : null}
                <Icon className={cn("relative size-4", active && "text-brand")} />
                <span className="relative">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="min-w-0 max-w-4xl space-y-4">{children}</div>
      </div>
    </>
  );
}
