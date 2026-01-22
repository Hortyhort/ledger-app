"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { signIn } from "next-auth/react";

import { Button } from "@/components/ui/button";

type SignInCardProps = {
  allowEmail: boolean;
};

export function SignInCard({ allowEmail }: SignInCardProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    await signIn("google", { callbackUrl: "/inbox" });
  };

  const handleEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    setError(null);

    const result = await signIn("email", {
      email,
      callbackUrl: "/inbox",
      redirect: false
    });

    if (result?.ok) {
      setStatus("sent");
    } else {
      setStatus("error");
      setError(result?.error ?? "Unable to send magic link.");
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-paper p-6 shadow-sm">
      <h1 className="font-serif text-3xl text-ink">Sign in</h1>
      <p className="mt-2 text-muted">
        Connect your account to access your Ledger inbox.
      </p>
      <div className="mt-6 flex flex-col gap-4">
        <Button
          variant="accent"
          size="lg"
          className="w-full justify-center"
          onClick={handleGoogle}
        >
          Continue with Google
        </Button>

        {allowEmail ? (
          <form onSubmit={handleEmail} className="grid gap-3">
            <label className="grid gap-2 text-sm font-medium text-ink">
              Email magic link
              <input
                type="email"
                name="email"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11 rounded-xl border border-line bg-white/80 px-3 text-base outline-none transition focus:border-accent"
                required
              />
            </label>
            <Button
              type="submit"
              variant="outline"
              className="w-full justify-center"
              disabled={status === "sending"}
            >
              {status === "sending" ? "Sending link..." : "Send magic link"}
            </Button>
            {status === "sent" ? (
              <p className="text-sm text-muted">
                Check your inbox for the sign-in link.
              </p>
            ) : null}
            {status === "error" && error ? (
              <p className="text-sm text-red-600">{error}</p>
            ) : null}
          </form>
        ) : (
          <p className="text-sm text-muted">
            Email magic links are disabled. Add SMTP settings to enable them.
          </p>
        )}
      </div>
    </div>
  );
}
