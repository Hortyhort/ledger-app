"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { apiFetch } from "@/lib/api-client";

type ApiKeyResponse = {
  token: string;
};

export default function SettingsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const response = await apiFetch<ApiKeyResponse>("/api/api-keys", {
        method: "POST"
      });
      setToken(response.token);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Unable to generate token",
        description:
          error instanceof Error ? error.message : "Something went wrong."
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevoke = async () => {
    setIsRevoking(true);
    try {
      await apiFetch("/api/api-keys", { method: "DELETE" });
      setToken(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Unable to revoke tokens",
        description:
          error instanceof Error ? error.message : "Something went wrong."
      });
    } finally {
      setIsRevoking(false);
    }
  };

  const handleCopy = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to copy token",
        description: "Copy manually from the field instead."
      });
    }
  };

  return (
    <section className="grid gap-6">
      <div className="rounded-2xl border border-line bg-paper/80 p-6 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">
          Settings
        </p>
        <h1 className="mt-3 font-serif text-3xl text-ink">Settings</h1>
        <p className="mt-2 text-muted">
          Profile, integrations, and workspace preferences will live here.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-paper p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Personal Access Token
            </h2>
            <p className="mt-1 text-sm text-muted">
              Use a token to connect the Ledger extension and scripts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleGenerate} disabled={isGenerating}>
              Generate new token
            </Button>
            <Button
              variant="ghost"
              onClick={handleRevoke}
              disabled={isRevoking}
            >
              Revoke all tokens
            </Button>
          </div>
        </div>

        {token ? (
          <div className="mt-4 rounded-xl border border-line bg-canvas/70 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              New token
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input value={token} readOnly className="font-mono text-xs" />
              <Button size="sm" variant="ghost" onClick={handleCopy}>
                Copy
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">
              You won't be able to view this again.
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Generate a token to authenticate external tools.
          </p>
        )}
      </div>
    </section>
  );
}
