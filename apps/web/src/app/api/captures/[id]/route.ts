import { NextResponse } from "next/server";
import { z } from "zod";

import { db, and, eq } from "@ledger/db";
import { captures, projects } from "@ledger/db/schema";
import { CaptureSchema } from "@ledger/shared";

import { AuthRequiredError, getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

const updateCaptureSchema = z
  .object({
    type: CaptureSchema.shape.type.optional(),
    projectId: CaptureSchema.shape.projectId,
    title: CaptureSchema.shape.title.optional()
  })
  .strict();

type CaptureRow = typeof captures.$inferSelect;

function toCapture(row: CaptureRow) {
  return CaptureSchema.parse({
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    type: row.type,
    title: row.title,
    url: row.url,
    sourceDomain: row.sourceDomain,
    contentText: row.contentText,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  });
}

function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}

function handleError(error: unknown) {
  if (error instanceof AuthRequiredError) {
    return jsonError("Unauthorized", 401);
  }

  if (error instanceof z.ZodError) {
    return jsonError("Invalid input", 400, error.flatten());
  }

  return jsonError("Internal server error", 500);
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await getAuthContext(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON", 400);
    }

    const parsedBody = updateCaptureSchema.safeParse(body);
    if (!parsedBody.success) {
      return jsonError("Invalid input", 400, parsedBody.error.flatten());
    }

    const hasUpdates = Object.values(parsedBody.data).some(
      (value) => value !== undefined
    );
    if (!hasUpdates) {
      return jsonError("No updates provided", 400);
    }

    const captureId = CaptureSchema.shape.id.safeParse(params.id);
    if (!captureId.success) {
      return jsonError("Invalid capture id", 400);
    }

    if (parsedBody.data.projectId) {
      const [project] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(
          and(
            eq(projects.id, parsedBody.data.projectId),
            eq(projects.userId, userId)
          )
        )
        .limit(1);

      if (!project) {
        return jsonError("Project not found", 404);
      }
    }

    const updateValues: Partial<CaptureRow> & { updatedAt: Date } = {
      updatedAt: new Date()
    };

    if (parsedBody.data.type !== undefined) {
      updateValues.type = parsedBody.data.type;
    }

    if (parsedBody.data.projectId !== undefined) {
      updateValues.projectId = parsedBody.data.projectId ?? null;
    }

    if (parsedBody.data.title !== undefined) {
      updateValues.title = parsedBody.data.title;
    }

    const updatedRows = await db
      .update(captures)
      .set(updateValues)
      .where(
        and(eq(captures.id, captureId.data), eq(captures.userId, userId))
      )
      .returning();

    const updated = updatedRows[0];
    if (!updated) {
      return jsonError("Capture not found", 404);
    }

    return NextResponse.json(toCapture(updated));
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await getAuthContext(request);

    const captureId = CaptureSchema.shape.id.safeParse(params.id);
    if (!captureId.success) {
      return jsonError("Invalid capture id", 400);
    }

    const deletedRows = await db
      .delete(captures)
      .where(
        and(eq(captures.id, captureId.data), eq(captures.userId, userId))
      )
      .returning({ id: captures.id });

    if (deletedRows.length === 0) {
      return jsonError("Capture not found", 404);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
