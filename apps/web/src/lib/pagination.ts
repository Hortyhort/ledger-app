import "server-only";

import { z } from "zod";

const cursorSchema = z.object({
  createdAt: z.string().datetime(),
  id: z.string().uuid()
});

export type Cursor = z.infer<typeof cursorSchema>;

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeCursor(raw: string): Cursor | null {
  if (!raw) {
    return null;
  }

  const decode = (encoding: "base64" | "base64url") => {
    const json = Buffer.from(raw, encoding).toString("utf8");
    return cursorSchema.parse(JSON.parse(json));
  };

  try {
    return decode("base64url");
  } catch (error) {
    try {
      return decode("base64");
    } catch {
      return null;
    }
  }
}
