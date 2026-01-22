import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@ledger/db";
import { projects } from "@ledger/db/schema";
import { ProjectSchema } from "@ledger/shared";

import { AuthRequiredError, getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

const createProjectSchema = z
  .object({
    name: ProjectSchema.shape.name
      .transform((value) => value.trim())
      .refine((value) => value.length > 0, { message: "Name required" })
      .refine((value) => value.length <= 100, { message: "Name too long" })
  })
  .strict();

type ProjectRow = typeof projects.$inferSelect;

function toProject(row: ProjectRow) {
  return ProjectSchema.parse({
    id: row.id,
    userId: row.userId,
    name: row.name,
    createdAt: row.createdAt.toISOString()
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

export async function GET(request: Request) {
  try {
    const { userId } = await getAuthContext(request);

    const rows = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(asc(projects.createdAt));

    return NextResponse.json(rows.map(toProject));
  } catch (error) {
    return handleError(error);
  }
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

    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid input", 400, parsed.error.flatten());
    }

    const normalizedName = parsed.data.name;

    try {
      const inserted = await db
        .insert(projects)
        .values({
          userId,
          name: normalizedName
        })
        .returning();

      const project = inserted[0];
      if (!project) {
        return jsonError("Unable to create project", 500);
      }

      return NextResponse.json(toProject(project));
    } catch (dbError: unknown) {
      // Check for unique constraint violation (PostgreSQL error code 23505)
      if (
        dbError &&
        typeof dbError === "object" &&
        "code" in dbError &&
        dbError.code === "23505"
      ) {
        return jsonError("Project already exists", 409);
      }
      throw dbError;
    }
  } catch (error) {
    return handleError(error);
  }
}
