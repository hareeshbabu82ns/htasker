import { requireSession } from "@/lib/server/session";
import { AppShell } from "@/components/app/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  const username = "username" in user && typeof user.username === "string" ? user.username : null;
  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        username,
        role: user.role === "admin" ? "admin" : "user",
        image: user.image ?? null,
        twoFactorEnabled: user.twoFactorEnabled === true,
      }}
    >
      {children}
    </AppShell>
  );
}
