import { Suspense } from "react";

import { SearchPageClient } from "./search-client";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-paper/70 p-6 text-sm text-muted">
          Loading search...
        </div>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
