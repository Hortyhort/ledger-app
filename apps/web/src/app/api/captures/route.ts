import { NextResponse } from "next/server";
import { z } from "zod";

import { db, and, desc, eq, ilike, lt, or } from "@ledger/db";
import { captures, projects } from "@ledger/db/schema";
import { CaptureSchema, CaptureTypeSchema } from "@ledger/shared";

import { AuthRequiredError, getAuthContext } from "@/lib/auth";
import { decodeCursor, encodeCursor } from "@/lib/pagination";

export const runtime = "nodejs";

const createCaptureSchema = z
  .object({
    type: CaptureSchema.shape.type,
    projectId: CaptureSchema.shape.projectId,
    title: CaptureSchema.shape.title.optional(),
    url: CaptureSchema.shape.url,
    contentText: CaptureSchema.shape.contentText
  })
  .strict();

const listQuerySchema = z
  .object({
    projectId: CaptureSchema.shape.projectId.optional(),
    type: CaptureTypeSchema.optional(),
    q: z.string().min(1).optional(),
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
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

export async function POST(request: Request) {
  try {
    const { userId } = await getAuthContext(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON", 400);
    }

    const parsed = createCaptureSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid input", 400, parsed.error.flatten());
    }

    const { type, projectId, title, url, contentText } = parsed.data;

    if (projectId) {
      const [project] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
        .limit(1);

      if (!project) {
        return jsonError("Project not found", 404);
      }
    }

    const trimmedContent = contentText.trim();
    const urlValue = url ?? undefined;

    const derivedUrl = urlValue ? new URL(urlValue) : null;
    const inferredTitle = title?.trim()
      ? title.trim()
      : derivedUrl
        ? `${derivedUrl.hostname}${derivedUrl.pathname}`
        : trimmedContent.slice(0, 60);

    const insertResult = await db
      .insert(captures)
      .values({
        userId,
        projectId: projectId ?? null,
        type,
        title: inferredTitle,
        url: urlValue ?? null,
        sourceDomain: derivedUrl?.hostname ?? null,
        contentText: trimmedContent
      })
      .returning();

    const created = insertResult[0];
    if (!created) {
      return jsonError("Unable to create capture", 500);
    }

    return NextResponse.json(toCapture(created));
  } catch (error) {
    return handleError(error);
  }
}

export async function GET(request: Request) {
  try {
    const { userId } = await getAuthContext(request);

    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      projectId: searchParams.get("projectId") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined
    });

    if (!parsed.success) {
      return jsonError("Invalid query", 400, parsed.error.flatten());
    }

    const limit = parsed.data.limit ?? 25;
    const q = parsed.data.q?.trim();
    const cursor = parsed.data.cursor
      ? decodeCursor(parsed.data.cursor)
      : null;

    if (parsed.data.cursor && !cursor) {
      return jsonError("Invalid cursor", 400);
    }

    const conditions = [eq(captures.userId, userId)];

    if (parsed.data.projectId) {
      conditions.push(eq(captures.projectId, parsed.data.projectId));
    }

    if (parsed.data.type) {
      conditions.push(eq(captures.type, parsed.data.type));
    }

    if (q) {
      const searchCondition = or(
        ilike(captures.title, `%${q}%`),
        ilike(captures.contentText, `%${q}%`)
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (cursor) {
      const cursorDate = new Date(cursor.createdAt);
      const cursorCondition = or(
        lt(captures.createdAt, cursorDate),
        and(eq(captures.createdAt, cursorDate), lt(captures.id, cursor.id))
      );
      if (cursorCondition) {
        conditions.push(cursorCondition);
      }
    }

    const rows = await db
      .select()
      .from(captures)
      .where(and(...conditions))
      .orderBy(desc(captures.createdAt), desc(captures.id))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    let items = rows;

    if (rows.length > limit) {
      const lastItem = rows[limit - 1];
      items = rows.slice(0, limit);
      nextCursor = encodeCursor({
        createdAt: lastItem.createdAt.toISOString(),
        id: lastItem.id
      });
    }

    return NextResponse.json({
      items: items.map(toCapture),
      nextCursor
    });
  } catch (error) {
    return handleError(error);
  }
}
