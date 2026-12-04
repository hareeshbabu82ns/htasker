"use client";
import { useState } from "react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { Copy, Fingerprint, KeyRound, Laptop, LogOut, Plus, ShieldCheck, ShieldOff, Smartphone, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Card, CardHeader, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useConfirm } from "@/components/ui/confirm";
import { authClient } from "@/lib/auth-client";
import { relativeTime } from "@/lib/format";

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-input p-4 font-mono text-sm">
        {codes.map((c) => (
          <span key={c} className="tabular">
            {c}
          </span>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => {
          void navigator.clipboard.writeText(codes.join("\n"));
          toast.success("Backup codes copied");
        }}
      >
        <Copy /> Copy codes
      </Button>
    </div>
  );
}

function TwoFactorCard() {
  const session = authClient.useSession();
  const router = useRouter();
  const enabled = session.data?.user.twoFactorEnabled === true;
  const [step, setStep] = useState<"idle" | "password" | "scan" | "codes" | "disable">("idle");
  const [password, setPassword] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setStep("idle");
    setPassword("");
    setCode("");
  };

  const start = async () => {
    setBusy(true);
    const res = await authClient.twoFactor.enable({ password, method: "totp" });
    setBusy(false);
    if (res.error || res.data === null || res.data.method !== "totp") return toast.error(res.error?.message ?? "Could not start setup");
    setQr(await QRCode.toDataURL(res.data.totpURI, { margin: 1, width: 240, color: { dark: "#0b0b0f", light: "#ffffff" } }));
    setSecret(new URL(res.data.totpURI).searchParams.get("secret") ?? "");
    setCodes(res.data.backupCodes);
    setStep("scan");
  };
  const verify = async () => {
    setBusy(true);
    const res = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    setBusy(false);
    if (res.error) return toast.error(res.error.message ?? "Invalid code");
    toast.success("Two-factor authentication enabled");
    setStep("codes");
    await session.refetch();
    router.refresh();
  };
  const disable = async () => {
    setBusy(true);
    const res = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (res.error) return toast.error(res.error.message ?? "Could not disable");
    toast.success("Two-factor authentication disabled");
    close();
    await session.refetch();
    router.refresh();
  };

  return (
    <Card>
      <CardHeader
        title="Two-factor authentication"
        description="Require a code from an authenticator app when signing in with a password."
        action={enabled ? <Badge className="bg-success/15 text-success"><ShieldCheck className="size-3" /> On</Badge> : <Badge>Off</Badge>}
      />
      <div className="flex flex-wrap gap-2 p-5 sm:p-6">
        {enabled ? (
          <>
            <Button variant="secondary" onClick={() => setStep("disable")}>
              <ShieldOff /> Disable 2FA
            </Button>
          </>
        ) : (
          <Button onClick={() => setStep("password")}>
            <ShieldCheck /> Set up authenticator
          </Button>
        )}
      </div>
      <Modal open={step !== "idle"} onOpenChange={(o) => !o && close()} title={step === "disable" ? "Disable two-factor" : step === "codes" ? "Save your backup codes" : "Set up two-factor"} size="sm">
        {step === "password" || step === "disable" ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void (step === "disable" ? disable() : start());
            }}
          >
            <Field label="Confirm your password" htmlFor="tf-pw">
              <Input id="tf-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
            </Field>
            <Button type="submit" className="w-full" variant={step === "disable" ? "danger" : "primary"} loading={busy}>
              {step === "disable" ? "Disable" : "Continue"}
            </Button>
          </form>
        ) : null}
        {step === "scan" ? (
          <div className="space-y-4">
            <p className="text-sm text-fg-muted">Scan with 1Password, Google Authenticator, Authy or any TOTP app, then enter the code.</p>
            {qr !== null ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL QR code
              <img src={qr} alt="Authenticator QR code" className="mx-auto size-56 rounded-2xl bg-white p-2" />
            ) : null}
            <div className="rounded-xl bg-input px-3 py-2 text-center font-mono text-xs break-all text-fg-muted">{secret}</div>
            <Field label="6-digit code" htmlFor="tf-code">
              <Input id="tf-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="h-12 text-center font-mono text-xl tracking-[0.4em]" autoFocus />
            </Field>
            <Button className="w-full" onClick={verify} loading={busy} disabled={code.replace(/\s/g, "").length < 6}>
              Verify and enable
            </Button>
          </div>
        ) : null}
        {step === "codes" ? (
          <div className="space-y-4">
            <p className="text-sm text-fg-muted">Each code works once if you lose access to your authenticator. Store them somewhere safe.</p>
            <BackupCodes codes={codes} />
            <Button className="w-full" onClick={close}>
              Done
            </Button>
          </div>
        ) : null}
      </Modal>
    </Card>
  );
}

function PasskeysCard() {
  const passkeys = authClient.useListPasskeys();
  const confirm = useConfirm();
  const [adding, setAdding] = useState(false);
  const add = async () => {
    setAdding(true);
    const name = `${navigator.platform || "Device"} · ${new Date().toLocaleDateString()}`;
    const res = await authClient.passkey.addPasskey({ name });
    setAdding(false);
    if (res?.error) return toast.error(res.error.message ?? "Could not add passkey");
    toast.success("Passkey added");
    await passkeys.refetch();
  };
  return (
    <Card>
      <CardHeader title="Passkeys" description="Sign in with Face ID, Touch ID, Windows Hello or a security key — no password needed." action={<Button size="sm" onClick={add} loading={adding}><Plus /> Add</Button>} />
      <div className="p-3">
        {passkeys.isPending ? (
          <Skeleton className="m-2 h-14" />
        ) : (passkeys.data ?? []).length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-fg-muted">No passkeys yet.</p>
        ) : (
          (passkeys.data ?? []).map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-input">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <Fingerprint className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{p.name ?? "Passkey"}</div>
                <div className="text-xs text-fg-subtle">Added {relativeTime(new Date(p.createdAt).toISOString())}</div>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Remove passkey"
                onClick={async () => {
                  if (!(await confirm({ title: "Remove passkey?", description: "You won't be able to sign in with it anymore.", confirmLabel: "Remove", danger: true }))) return;
                  const res = await authClient.passkey.deletePasskey({ id: p.id });
                  if (res.error) return toast.error(res.error.message ?? "Could not remove");
                  await passkeys.refetch();
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function SessionsCard() {
  const qc = useQueryClient();
  const current = authClient.useSession();
  const sessions = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const res = await authClient.listSessions();
      return res.data ?? [];
    },
  });
  return (
    <Card>
      <CardHeader
        title="Active sessions"
        description="Devices currently signed in to your account."
        action={
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              await authClient.revokeOtherSessions();
              toast.success("Signed out other devices");
              await qc.invalidateQueries({ queryKey: ["sessions"] });
            }}
          >
            <LogOut /> Sign out others
          </Button>
        }
      />
      <div className="p-3">
        {(sessions.data ?? []).map((s) => {
          const mobile = /mobile|iphone|android|ipad/i.test(s.userAgent ?? "");
          const isCurrent = s.token === current.data?.session.token;
          return (
            <div key={s.id} className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-input">
              <span className="grid size-10 place-items-center rounded-xl bg-input text-fg-muted">{mobile ? <Smartphone className="size-5" /> : <Laptop className="size-5" />}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className="truncate">{(s.userAgent ?? "Unknown device").split(")")[0]?.split("(")[1] ?? "Browser"}</span>
                  {isCurrent ? <Badge className="bg-success/15 text-success">This device</Badge> : null}
                </div>
                <div className="text-xs text-fg-subtle">
                  {s.ipAddress ?? "Unknown IP"} · active {relativeTime(new Date(s.updatedAt).toISOString())}
                </div>
              </div>
              {!isCurrent ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Revoke session"
                  onClick={async () => {
                    await authClient.revokeSession({ token: s.token });
                    await qc.invalidateQueries({ queryKey: ["sessions"] });
                  }}
                >
                  <KeyRound />
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function SecurityPage() {
  return (
    <>
      <TwoFactorCard />
      <PasskeysCard />
      <SessionsCard />
    </>
  );
}
