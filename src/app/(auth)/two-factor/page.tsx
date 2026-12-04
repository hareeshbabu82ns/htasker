"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export default function TwoFactorPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"totp" | "backup">("totp");
  const [code, setCode] = useState("");
  const [trust, setTrust] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res =
      mode === "totp"
        ? await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, ""), trustDevice: trust })
        : await authClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice: trust });
    setLoading(false);
    if (res.error) return setError(res.error.message ?? "Invalid code");
    router.replace("/dashboard");
    router.refresh();
  };

  return (
    <div>
      <div className="brand-gradient mb-6 grid size-14 place-items-center rounded-2xl text-white shadow-glow">
        <ShieldCheck className="size-7" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">Two-step verification</h1>
      <p className="mt-1.5 text-fg-muted">{mode === "totp" ? "Enter the 6-digit code from your authenticator app." : "Enter one of your saved backup codes."}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label={mode === "totp" ? "Authentication code" : "Backup code"} htmlFor="code">
          <Input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode={mode === "totp" ? "numeric" : "text"}
            autoComplete="one-time-code"
            maxLength={mode === "totp" ? 7 : 32}
            className="h-14 text-center font-mono text-2xl tracking-[0.4em]"
            autoFocus
            required
          />
        </Field>
        <label className="flex items-center justify-between rounded-2xl bg-input px-4 py-3 text-sm">
          Trust this device for 30 days
          <Switch checked={trust} onCheckedChange={setTrust} label="Trust this device" />
        </label>
        {error !== null ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Verify
        </Button>
      </form>
      <div className="mt-6 flex justify-between text-sm">
        <button type="button" className="text-brand hover:underline" onClick={() => { setMode(mode === "totp" ? "backup" : "totp"); setCode(""); }}>
          {mode === "totp" ? "Use a backup code" : "Use authenticator app"}
        </button>
        <Link href="/login" className="text-fg-muted hover:text-fg">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
