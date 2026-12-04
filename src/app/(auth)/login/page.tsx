"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, LogIn } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { usePublicStatus } from "@/hooks/use-status";

function nextPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const n = new URLSearchParams(window.location.search).get("next");
  return n !== null && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const status = usePublicStatus();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status.data?.needsSetup === true) router.replace("/register");
  }, [status.data, router]);

  const finish = () => {
    router.replace(nextPath());
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = identifier.includes("@")
      ? await authClient.signIn.email({ email: identifier.trim(), password })
      : await authClient.signIn.username({ username: identifier.trim(), password });
    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Invalid credentials");
      return;
    }
    if (res.data !== null && "twoFactorRedirect" in res.data && res.data.twoFactorRedirect === true) return;
    finish();
  };

  const passkey = async () => {
    setPasskeyLoading(true);
    const res = await authClient.signIn.passkey();
    setPasskeyLoading(false);
    if (res?.error) {
      toast.error(res.error.message ?? "Passkey sign-in failed");
      return;
    }
    finish();
  };

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1.5 text-fg-muted">Sign in to continue tracking.</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Email or username" htmlFor="identifier">
          <Input id="identifier" autoComplete="username webauthn" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error !== null ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          <LogIn /> Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-fg-subtle">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <Button variant="secondary" size="lg" className="w-full" onClick={passkey} loading={passkeyLoading}>
        <Fingerprint /> Sign in with a passkey
      </Button>

      {status.data?.registrationOpen === true ? (
        <p className="mt-8 text-center text-sm text-fg-muted">
          New here?{" "}
          <Link href="/register" className="font-medium text-brand hover:underline">
            Create an account
          </Link>
        </p>
      ) : null}
    </div>
  );
}
