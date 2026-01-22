import "../globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ledger",
  description: "Work memory with citations"
};

export default function AuthLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen text-ink">
        <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-6 py-10">
          <header className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              Ledger
            </p>
            <p className="font-serif text-2xl text-ink">Work memory</p>
          </header>
          <main className="flex flex-1 items-center justify-center">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
