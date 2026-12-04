"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, UserPlus } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/card";
import { usePublicStatus } from "@/hooks/use-status";

export default function RegisterPage() {
  const status = usePublicStatus();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status.isLoading) return <Skeleton className="h-96" />;
  const setup = status.data?.needsSetup === true;

  if (status.data !== undefined && !status.data.registrationOpen) {
    return (
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Registration closed</h1>
        <p className="mt-2 text-fg-muted">Ask an administrator to create an account for you or to allow your email domain.</p>
        <Button asChild variant="secondary" size="lg" className="mt-8 w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) return setError("Passwords do not match");
    setLoading(true);
    const res = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, username: username.trim() === "" ? undefined : username.trim() });
    setLoading(false);
    if (res.error) return setError(res.error.message ?? "Could not create account");
    router.replace("/dashboard");
    router.refresh();
  };

  return (
    <div>
      {setup ? (
        <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
          <Crown className="size-3.5" /> First-time setup
        </div>
      ) : null}
      <h1 className="text-3xl font-semibold tracking-tight">{setup ? "Create the admin account" : "Create your account"}</h1>
      <p className="mt-1.5 text-fg-muted">{setup ? "This first account manages users and registration settings." : "Start tracking anything in under a minute."}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Full name" htmlFor="name">
          <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="email">
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Username" htmlFor="username" hint="Optional, for sign in">
            <Input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} pattern="[a-z0-9_.]{3,32}" />
          </Field>
        </div>
        <Field label="Password" htmlFor="password" hint="At least 8 characters">
          <Input id="password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Field label="Confirm password" htmlFor="confirm">
          <Input id="confirm" type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </Field>
        {error !== null ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          <UserPlus /> {setup ? "Create admin account" : "Create account"}
        </Button>
      </form>
      {!setup ? (
        <p className="mt-8 text-center text-sm text-fg-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Sign in
          </Link>
        </p>
      ) : null}
    </div>
  );
}
