import { and, eq } from "drizzle-orm";

import { db } from "@ledger/db";
import { projects } from "@ledger/db/schema";
import { ProjectSchema } from "@ledger/shared";

import { CaptureList } from "@/components/captures/capture-list";
import { requireUser } from "@/lib/auth";

export default async function ProjectPage({
  params
}: {
  params: { id: string };
}) {
  const { userId } = await requireUser();
  const parsedId = ProjectSchema.shape.id.safeParse(params.id);

  if (!parsedId.success) {
    return <ProjectMissing />;
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, parsedId.data), eq(projects.userId, userId)))
    .limit(1);

  if (!project) {
    return <ProjectMissing />;
  }

  return (
    <section className="grid gap-6">
      <div className="rounded-2xl border border-line bg-paper/80 p-6 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Project</p>
        <h1 className="mt-3 font-serif text-3xl text-ink">{project.name}</h1>
        <p className="mt-2 text-muted">
          Captures linked to this project.
        </p>
      </div>
      <CaptureList projectId={project.id} />
    </section>
  );
}

function ProjectMissing() {
  return (
    <section className="grid gap-6">
      <div className="rounded-2xl border border-dashed border-line bg-paper/70 p-8 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">
          Project not found
        </p>
        <p className="mt-3 font-serif text-2xl text-ink">
          This project does not exist.
        </p>
        <p className="mt-2 text-sm text-muted">
          Create a project in the inbox to get started.
        </p>
      </div>
    </section>
  );
}
