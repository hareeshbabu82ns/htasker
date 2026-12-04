"use client";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Switch } from "@/components/ui/switch";
import { useConfirm } from "@/components/ui/confirm";
import { qk, useApiKeys, useTrackers } from "@/hooks/queries";
import { api } from "@/lib/api-client";
import { relativeTime } from "@/lib/format";
import type { ApiKeyDTO } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label="Copy"
      onClick={() => {
        void navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}

function Code({ children }: { children: string }) {
  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-2xl border border-line bg-[#0b0b10] p-4 pr-12 font-mono text-[12.5px] leading-relaxed text-[#d9d9e3]">{children}</pre>
      <div className="absolute right-2 top-2 text-white">
        <CopyButton text={children} />
      </div>
    </div>
  );
}

export default function ApiKeysPage() {
  const keys = useApiKeys();
  const trackers = useTrackers();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [write, setWrite] = useState(true);
  const [expires, setExpires] = useState("never");
  const [token, setToken] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => api.post<{ key: ApiKeyDTO; token: string }>("/api-keys", { name, scopes: write ? ["read", "write"] : ["read"], expiresInDays: expires === "never" ? null : Number(expires) }),
    onSuccess: async (res) => {
      setToken(res.token);
      await qc.invalidateQueries({ queryKey: qk.apiKeys });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.del(`/api-keys/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.apiKeys }),
  });

  const origin = useSyncExternalStore(
    () => () => undefined,
    () => window.location.origin,
    () => "https://your-host",
  );
  const example = trackers.data?.[0]?.slug ?? "coffee";

  return (
    <>
      <Card>
        <CardHeader title="API keys" description="Let other apps, scripts, shortcuts and devices push entries." action={<Button size="sm" onClick={() => { setOpen(true); setToken(null); setName(""); }}><Plus /> New key</Button>} />
        <div className="p-3">
          {keys.isLoading ? (
            <Skeleton className="m-2 h-14" />
          ) : (keys.data ?? []).length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">No API keys yet.</p>
          ) : (
            (keys.data ?? []).map((k) => (
              <div key={k.id} className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-input">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <KeyRound className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{k.name}</span>
                    {k.scopes.map((s) => (
                      <Badge key={s}>{s}</Badge>
                    ))}
                  </div>
                  <div className="truncate text-xs text-fg-subtle">
                    <code className="font-mono">{k.prefix}…</code> · used {relativeTime(k.lastUsedAt)}
                    {k.expiresAt !== null ? ` · expires ${new Date(k.expiresAt).toLocaleDateString()}` : ""}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Revoke ${k.name}`}
                  onClick={async () => {
                    if (await confirm({ title: `Revoke ${k.name}?`, description: "Apps using this key will immediately lose access.", confirmLabel: "Revoke", danger: true })) revoke.mutate(k.id);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Quick start" description="Send the key as a Bearer token or in the x-api-key header. Trackers can be referenced by id, slug or name." />
        <div className="space-y-4 p-5 sm:p-6">
          <div>
            <h3 className="mb-2 text-sm font-medium">Log an entry</h3>
            <Code>{`curl -X POST ${origin}/api/v1/entries \\
  -H "Authorization: Bearer htk_..." \\
  -H "Content-Type: application/json" \\
  -d '{"tracker":"${example}","value":4.5,"note":"from my script","props":{}}'`}</Code>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Batch (up to 500)</h3>
            <Code>{`curl -X POST ${origin}/api/v1/entries \\
  -H "x-api-key: htk_..." -H "Content-Type: application/json" \\
  -d '[{"tracker":"${example}","value":1,"timestamp":"2026-01-01T08:00:00Z"},
       {"tracker":"${example}","value":2}]'`}</Code>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Start / stop a timer</h3>
            <Code>{`curl -X POST ${origin}/api/v1/trackers/<id>/timer \\
  -H "Authorization: Bearer htk_..." -H "Content-Type: application/json" \\
  -d '{"action":"toggle"}'`}</Code>
          </div>
          <div className="grid gap-2 text-sm text-fg-muted sm:grid-cols-2">
            {[
              ["GET", "/api/v1/trackers"],
              ["GET", "/api/v1/trackers/:id/entries"],
              ["GET", "/api/v1/trackers/:id/stats?range=30d"],
              ["POST", "/api/v1/trackers/:id/entries"],
              ["PATCH", "/api/v1/entries/:id"],
              ["DELETE", "/api/v1/entries/:id"],
              ["GET", "/api/v1/export?format=csv"],
              ["POST", "/api/v1/import"],
            ].map(([m, p]) => (
              <div key={`${m}${p}`} className="flex items-center gap-2 rounded-xl bg-input px-3 py-2 font-mono text-xs">
                <span className={m === "GET" ? "text-success" : m === "DELETE" ? "text-danger" : "text-brand"}>{m}</span>
                <span className="truncate">{p}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Modal open={open} onOpenChange={setOpen} title={token === null ? "New API key" : "Copy your key"} size="sm">
        {token === null ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
          >
            <Field label="Name" htmlFor="k-name" hint="e.g. iOS Shortcuts, Home Assistant">
              <Input id="k-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
            </Field>
            <Field label="Expires" htmlFor="k-exp">
              <Select id="k-exp" value={expires} onChange={(e) => setExpires(e.target.value)}>
                <option value="never">Never</option>
                <option value="30">In 30 days</option>
                <option value="90">In 90 days</option>
                <option value="365">In 1 year</option>
              </Select>
            </Field>
            <label className="flex items-center justify-between rounded-2xl bg-input px-4 py-3 text-sm">
              Allow writing entries
              <Switch checked={write} onCheckedChange={setWrite} label="Allow write" />
            </label>
            <Button type="submit" className="w-full" loading={create.isPending}>
              Create key
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-fg-muted">This is the only time the key is shown. Store it in a password manager.</p>
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-input p-3">
              <code className="min-w-0 flex-1 break-all font-mono text-xs">{token}</code>
              <CopyButton text={token} />
            </div>
            <Button className="w-full" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
