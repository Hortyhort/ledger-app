import { CaptureList } from "@/components/captures/capture-list";

export default function InboxPage() {
  return (
    <section className="grid gap-6">
      <div className="rounded-2xl border border-line bg-paper/80 p-6 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Inbox</p>
        <h1 className="mt-3 font-serif text-3xl text-ink">
          Evidence-backed work memory
        </h1>
        <p className="mt-2 text-muted">
          Review every capture with sources, intent, and context in one calm
          list.
        </p>
      </div>
      <CaptureList />
    </section>
  );
}
