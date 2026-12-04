"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion } from "motion/react";
import { ChartSpline, FolderKanban, Layers, LayoutDashboard, LogOut, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Plus, Settings, Shield, Sun, Zap } from "lucide-react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/card";
import { MenuContent, MenuItem, MenuLabel, MenuRoot, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { LogoMark } from "./logo";
import { ShellProvider, useShell, type AppUser } from "./shell-context";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/trackers", label: "Trackers", icon: Layers },
  { href: "/groups", label: "Groups", icon: FolderKanban },
  { href: "/insights", label: "Insights", icon: ChartSpline },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Avatar({ user, className }: { user: AppUser; className?: string }) {
  const initials = (user.name || user.email)
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return <span className={cn("brand-gradient grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white", className)}>{initials}</span>;
}

function UserMenu({ collapsed, align = "start" }: { collapsed: boolean; align?: "start" | "end" }) {
  const { user } = useShell();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  return (
    <MenuRoot>
      <MenuTrigger className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-input", collapsed && "justify-center")} aria-label="Account menu">
        <Avatar user={user} />
        {!collapsed ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block truncate text-xs text-fg-subtle">{user.role === "admin" ? "Administrator" : user.email}</span>
          </span>
        ) : null}
      </MenuTrigger>
      <MenuContent align={align} className="w-60">
        <MenuLabel>{user.email}</MenuLabel>
        <MenuItem icon={<Settings />} onSelect={() => router.push("/settings")}>
          Settings
        </MenuItem>
        {user.role === "admin" ? (
          <MenuItem icon={<Shield />} onSelect={() => router.push("/settings/admin")}>
            Administration
          </MenuItem>
        ) : null}
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        {(
          [
            ["light", "Light", <Sun key="l" />],
            ["dark", "Dark", <Moon key="d" />],
            ["system", "System", <Monitor key="s" />],
          ] as const
        ).map(([value, label, icon]) => (
          <MenuItem key={value} icon={icon} onSelect={() => setTheme(value)}>
            <span className="flex-1">{label}</span>
            {theme === value ? <span className="size-1.5 rounded-full bg-brand" /> : null}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem
          danger
          icon={<LogOut />}
          onSelect={async () => {
            await authClient.signOut();
            router.replace("/login");
            router.refresh();
          }}
        >
          Sign out
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const { openQuickLog } = useShell();
  const collapsed = useSyncExternalStore(
    (cb) => {
      window.addEventListener("sidebar-toggle", cb);
      return () => window.removeEventListener("sidebar-toggle", cb);
    },
    () => window.localStorage.getItem("sidebar-collapsed") === "1",
    () => false,
  );
  const toggle = () => {
    window.localStorage.setItem("sidebar-collapsed", collapsed ? "0" : "1");
    window.dispatchEvent(new Event("sidebar-toggle"));
  };
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-bg-elevated/40 px-3 pb-4 pt-5 backdrop-blur-xl transition-[width] duration-300 ease-[var(--ease-spring)] md:flex",
        collapsed ? "w-[84px]" : "w-[84px] lg:w-[264px]",
      )}
    >
      <div className={cn("mb-6 flex items-center px-2", collapsed ? "justify-center" : "justify-center lg:justify-between")}>
        <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Dashboard">
          <LogoMark className="size-9" />
          <span className={cn("text-[17px] font-semibold tracking-tight", collapsed ? "hidden" : "hidden lg:inline")}>HTracker</span>
        </Link>
        <button type="button" onClick={toggle} className={cn("rounded-lg p-1.5 text-fg-subtle transition hover:bg-input hover:text-fg", collapsed ? "hidden" : "hidden lg:block")} aria-label="Collapse sidebar">
          <PanelLeftClose className="size-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={openQuickLog}
        className={cn("brand-gradient mb-5 flex h-11 items-center gap-2 rounded-2xl px-3 text-sm font-medium text-white shadow-glow transition hover:brightness-110 active:scale-[0.98]", collapsed ? "justify-center" : "justify-center lg:justify-start")}
      >
        <Zap className="size-4 shrink-0" fill="currentColor" />
        <span className={cn("flex-1 text-left", collapsed ? "hidden" : "hidden lg:inline")}>Quick log</span>
        <Kbd className={cn("border-white/20 bg-white/15 text-white/90", collapsed ? "hidden" : "hidden lg:inline")}>⌘K</Kbd>
      </button>

      <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                collapsed ? "justify-center" : "justify-center lg:justify-start",
                active ? "text-fg" : "text-fg-muted hover:bg-input hover:text-fg",
              )}
            >
              {active ? <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-input ring-1 ring-line" transition={{ type: "spring", bounce: 0.15, duration: 0.5 }} /> : null}
              <Icon className={cn("relative size-[18px] shrink-0", active && "text-brand")} />
              <span className={cn("relative", collapsed ? "hidden" : "hidden lg:inline")}>{label}</span>
            </Link>
          );
        })}
      </nav>

      {collapsed ? (
        <button type="button" onClick={toggle} className="mx-auto mb-3 hidden rounded-lg p-2 text-fg-subtle transition hover:bg-input hover:text-fg lg:block" aria-label="Expand sidebar">
          <PanelLeftOpen className="size-4" />
        </button>
      ) : null}
      <div className="hidden lg:block">
        <UserMenu collapsed={collapsed} />
      </div>
      <div className="lg:hidden">
        <UserMenu collapsed />
      </div>
    </aside>
  );
}

function MobileHeader() {
  return (
    <header className="glass pt-safe sticky top-0 z-30 border-b border-line md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2" aria-label="Dashboard">
          <LogoMark className="size-8" />
          <span className="font-semibold tracking-tight">HTracker</span>
        </Link>
        <div className="w-44">
          <UserMenu collapsed align="end" />
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const { openQuickLog } = useShell();
  const items = [NAV[0], NAV[1], null, NAV[3], NAV[4]];
  return (
    <nav className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line md:hidden" aria-label="Main">
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        {items.map((item) => {
          if (item === null) {
            return (
              <div key="fab" className="flex justify-center">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={openQuickLog}
                  aria-label="Quick log"
                  className="brand-gradient -mt-7 grid size-14 place-items-center rounded-2xl text-white shadow-glow ring-4 ring-bg"
                >
                  <Plus className="size-6" strokeWidth={2.6} />
                </motion.button>
              </div>
            );
          }
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="relative flex flex-col items-center gap-1 py-1">
              <Icon className={cn("size-[22px] transition-colors", active ? "text-brand" : "text-fg-subtle")} strokeWidth={active ? 2.4 : 2} />
              <span className={cn("text-[10px] font-medium", active ? "text-fg" : "text-fg-subtle")}>{item.label}</span>
              {active ? <motion.span layoutId="bottom-dot" className="absolute -top-1 h-1 w-6 rounded-full bg-brand" /> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Hotkeys() {
  const { openQuickLog, openTrackerForm } = useShell();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openQuickLog();
      }
      const target = e.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (!typing && !e.metaKey && !e.ctrlKey && e.key === "n") {
        e.preventDefault();
        openTrackerForm();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openQuickLog, openTrackerForm]);
  return null;
}

export function AppShell({ user, children }: { user: AppUser; children: ReactNode }) {
  return (
    <ShellProvider user={user}>
      <Hotkeys />
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader />
          <main className="flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-10 md:pt-8 lg:px-8 2xl:px-12">{children}</main>
        </div>
      </div>
      <BottomNav />
    </ShellProvider>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-8">
      <div className="min-w-0">
        {eyebrow !== undefined ? <div suppressHydrationWarning className="mb-1 text-xs font-medium uppercase tracking-wider text-fg-subtle">{eyebrow}</div> : null}
        <h1 suppressHydrationWarning className="text-gradient text-[28px] font-semibold leading-tight tracking-tight md:text-[34px]">{title}</h1>
        {description !== undefined ? <p className="mt-1 text-[15px] text-fg-muted">{description}</p> : null}
      </div>
      {actions !== undefined ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
