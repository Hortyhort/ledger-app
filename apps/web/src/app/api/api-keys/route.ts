import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@ledger/db";
import { apiKeys } from "@ledger/db/schema";

import { AuthRequiredError, generatePatToken, requireUser } from "@/lib/auth";

export const runtime = "nodejs";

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

export async function POST() {
  try {
    const { userId } = await requireUser({ onUnauthenticated: "throw" });
    const { token, hash } = generatePatToken();

    const inserted = await db
      .insert(apiKeys)
      .values({
        userId,
        tokenHash: hash
      })
      .returning({ id: apiKeys.id });

    if (!inserted[0]) {
      return jsonError("Unable to create token", 500);
    }

    return NextResponse.json({ token }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE() {
  try {
    const { userId } = await requireUser({ onUnauthenticated: "throw" });

    await db
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(and(eq(apiKeys.userId, userId), isNull(apiKeys.revokedAt)));

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
