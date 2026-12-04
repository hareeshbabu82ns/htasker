"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useShell } from "@/components/app/shell-context";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { authClient } from "@/lib/auth-client";

export default function ProfilePage() {
  const { user } = useShell();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username ?? "");
  const [saving, setSaving] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [changing, setChanging] = useState(false);

  return (
    <>
      <Card>
        <CardHeader title="Profile" description="How you appear and sign in." />
        <form
          className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            const res = await authClient.updateUser({ name, ...(username !== "" && username !== user.username ? { username } : {}) });
            setSaving(false);
            if (res.error) return toast.error(res.error.message ?? "Could not save");
            toast.success("Profile saved");
            router.refresh();
          }}
        >
          <Field label="Full name" htmlFor="p-name">
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Username" htmlFor="p-user">
            <Input id="p-user" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} pattern="[a-z0-9_.]{3,32}" />
          </Field>
          <Field label="Email" htmlFor="p-email" hint="Contact an administrator to change your email.">
            <Input id="p-email" value={user.email} disabled />
          </Field>
          <Field label="Role">
            <Input value={user.role === "admin" ? "Administrator" : "Member"} disabled />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={saving}>
              Save profile
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Appearance" description="Dark mode looks best, but it's your call." />
        <div className="p-5 sm:p-6">
          <Segmented
            value={theme ?? "system"}
            onChange={setTheme}
            options={[
              { value: "light", label: <><Sun className="size-4" /> Light</> },
              { value: "dark", label: <><Moon className="size-4" /> Dark</> },
              { value: "system", label: <><Monitor className="size-4" /> System</> },
            ]}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title="Password" description="Changing it signs you out of other devices." />
        <form
          className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setChanging(true);
            const res = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
            setChanging(false);
            if (res.error) return toast.error(res.error.message ?? "Could not change password");
            setCurrent("");
            setNext("");
            toast.success("Password changed");
          }}
        >
          <Field label="Current password" htmlFor="pw-cur">
            <Input id="pw-cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
          <Field label="New password" htmlFor="pw-new">
            <Input id="pw-new" type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" loading={changing}>
              Change password
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
