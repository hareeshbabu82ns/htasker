"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Crown, MoreHorizontal, Plus, ShieldOff, Trash2, UserCheck, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/components/app/shell-context";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Modal } from "@/components/ui/modal";
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from "@/components/ui/menu";
import { useConfirm } from "@/components/ui/confirm";
import { qk, useAppSettings } from "@/hooks/queries";
import { api } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { relativeTime } from "@/lib/format";
import type { AppSettingsDTO } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { normalizeDomain } from "@/lib/schemas";

function ListEditor({ label, placeholder, values, onChange, normalize = (v: string) => v.trim().toLowerCase() }: { label: string; placeholder: string; values: string[]; onChange: (v: string[]) => void; normalize?: (v: string) => string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const items = [...new Set(draft.split(/[\s,;]+/).map(normalize).filter((s) => s !== "" && !values.includes(s)))];
    if (items.length > 0) onChange([...values, ...items]);
    setDraft("");
  };
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="secondary" onClick={add} aria-label={`Add ${label}`}>
          <Plus />
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full border border-line bg-input py-1 pl-3 pr-1 text-xs">
            {v}
            <button type="button" className="rounded-full p-0.5 text-fg-subtle hover:bg-card-hover hover:text-fg" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        {values.length === 0 ? <span className="text-xs text-fg-subtle">None</span> : null}
      </div>
    </Field>
  );
}

function RegistrationCard() {
  const settings = useAppSettings(true);
  if (settings.data === undefined) return <Skeleton className="h-64 rounded-3xl" />;
  return <RegistrationForm initial={settings.data} />;
}

function RegistrationForm({ initial }: { initial: AppSettingsDTO }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<AppSettingsDTO>(initial);
  const save = useMutation({
    mutationFn: (d: AppSettingsDTO) => api.patch<AppSettingsDTO>("/admin/settings", d),
    onSuccess: async () => {
      toast.success("Registration settings saved");
      await qc.invalidateQueries({ queryKey: qk.settings });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Card>
      <CardHeader title="Registration" description="Control who can create an account." />
      <div className="space-y-5 p-5 sm:p-6">
        <Segmented
          value={draft.registrationMode}
          onChange={(v) => setDraft({ ...draft, registrationMode: v })}
          options={[
            { value: "closed", label: "Closed" },
            { value: "restricted", label: "Allow-list" },
            { value: "open", label: "Open" },
          ]}
        />
        <p className="text-sm text-fg-muted">
          {draft.registrationMode === "closed"
            ? "Only administrators can create accounts."
            : draft.registrationMode === "open"
              ? "Anyone who can reach this server can register."
              : "Only emails listed below, or on the listed domains, can register."}
        </p>
        {draft.registrationMode === "restricted" ? (
          <div className="grid gap-5 md:grid-cols-2">
            <ListEditor label="Allowed domains" placeholder="example.com" normalize={normalizeDomain} values={draft.allowedDomains} onChange={(allowedDomains) => setDraft({ ...draft, allowedDomains })} />
            <ListEditor label="Allowed emails" placeholder="friend@gmail.com" values={draft.allowedEmails} onChange={(allowedEmails) => setDraft({ ...draft, allowedEmails })} />
          </div>
        ) : null}
        <Button loading={save.isPending} onClick={() => save.mutate(draft)}>
          Save settings
        </Button>
      </div>
    </Card>
  );
}

function UsersCard() {
  const { user: me } = useShell();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const users = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      const res = await authClient.admin.listUsers({ query: { limit: 200, sortBy: "createdAt", sortDirection: "asc" } });
      if (res.error) throw new Error(res.error.message ?? "Failed to load users");
      return res.data.users;
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "users"] });
  const run = async (fn: () => Promise<{ error: { message?: string } | null }>, ok: string) => {
    const res = await fn();
    if (res.error) return toast.error(res.error.message ?? "Action failed");
    toast.success(ok);
    await refresh();
  };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "user" as "user" | "admin" });
  const [creating, setCreating] = useState(false);

  return (
    <Card>
      <CardHeader title="Users" description={users.data === undefined ? undefined : `${users.data.length} account${users.data.length === 1 ? "" : "s"}`} action={<Button size="sm" onClick={() => setOpen(true)}><Plus /> Add user</Button>} />
      <div className="p-3">
        {users.isLoading ? (
          <Skeleton className="m-2 h-14" />
        ) : (
          (users.data ?? []).map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-input">
              <span className="brand-gradient grid size-10 shrink-0 place-items-center rounded-full text-xs font-semibold text-white">{u.name.slice(0, 2).toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-medium">{u.name}</span>
                  {u.role === "admin" ? <Badge className="bg-brand-soft text-brand"><Crown className="size-3" /> Admin</Badge> : null}
                  {u.banned === true ? <Badge className="bg-danger-soft text-danger">Banned</Badge> : null}
                  {u.id === me.id ? <Badge>You</Badge> : null}
                </div>
                <div className="truncate text-xs text-fg-subtle">
                  {u.email} · joined {relativeTime(new Date(u.createdAt).toISOString())}
                </div>
              </div>
              {u.id !== me.id ? (
                <MenuRoot>
                  <MenuTrigger className="rounded-lg p-2 text-fg-subtle transition hover:bg-card-hover hover:text-fg" aria-label="User actions">
                    <MoreHorizontal className="size-4" />
                  </MenuTrigger>
                  <MenuContent>
                    {u.role === "admin" ? (
                      <MenuItem icon={<ShieldOff />} onSelect={() => run(() => authClient.admin.setRole({ userId: u.id, role: "user" }), "Admin removed")}>
                        Remove admin
                      </MenuItem>
                    ) : (
                      <MenuItem icon={<Crown />} onSelect={() => run(() => authClient.admin.setRole({ userId: u.id, role: "admin" }), "Promoted to admin")}>
                        Make admin
                      </MenuItem>
                    )}
                    {u.banned === true ? (
                      <MenuItem icon={<UserCheck />} onSelect={() => run(() => authClient.admin.unbanUser({ userId: u.id }), "User unbanned")}>
                        Unban
                      </MenuItem>
                    ) : (
                      <MenuItem icon={<Ban />} onSelect={() => run(() => authClient.admin.banUser({ userId: u.id }), "User banned")}>
                        Ban
                      </MenuItem>
                    )}
                    <MenuItem
                      danger
                      icon={<Trash2 />}
                      onSelect={async () => {
                        if (await confirm({ title: `Delete ${u.name}?`, description: "Their account is removed. Their tracked data stays in the database.", confirmLabel: "Delete user", danger: true })) {
                          await run(() => authClient.admin.removeUser({ userId: u.id }), "User deleted");
                        }
                      }}
                    >
                      Delete
                    </MenuItem>
                  </MenuContent>
                </MenuRoot>
              ) : null}
            </div>
          ))
        )}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Add user" size="sm">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setCreating(true);
            const res = await authClient.admin.createUser({ name: form.name, email: form.email, password: form.password, role: form.role });
            setCreating(false);
            if (res.error) return toast.error(res.error.message ?? "Could not create user");
            toast.success("User created");
            setOpen(false);
            setForm({ name: "", email: "", password: "", role: "user" });
            await refresh();
          }}
        >
          <Field label="Name" htmlFor="u-name">
            <Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
          </Field>
          <Field label="Email" htmlFor="u-email">
            <Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          <Field label="Temporary password" htmlFor="u-pw">
            <Input id="u-pw" type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" />
          </Field>
          <Field label="Role" htmlFor="u-role">
            <Select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value === "admin" ? "admin" : "user" })}>
              <option value="user">Member</option>
              <option value="admin">Administrator</option>
            </Select>
          </Field>
          <Button type="submit" className="w-full" loading={creating}>
            Create user
          </Button>
        </form>
      </Modal>
    </Card>
  );
}

export default function AdminPage() {
  const { user } = useShell();
  if (user.role !== "admin") return <p className="text-fg-muted">Administrators only.</p>;
  return (
    <>
      <RegistrationCard />
      <UsersCard />
    </>
  );
}
