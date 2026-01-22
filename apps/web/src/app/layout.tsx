import "./globals.css";

import type { Metadata } from "next";

import { SiteNav } from "@/components/site-nav";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "Ledger",
  description: "Work memory with citations"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen text-ink">
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 pb-12 pt-6">
          <header className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper/80 px-6 py-4 shadow-sm backdrop-blur">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted">
                Ledger
              </p>
              <p className="font-serif text-2xl text-ink">Work memory</p>
            </div>
            <SiteNav />
          </header>
          <main className="flex-1">{children}</main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
