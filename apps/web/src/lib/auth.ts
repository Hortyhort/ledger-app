import "server-only";

import type { NextAuthOptions } from "next-auth";
import { createHash, randomBytes } from "crypto";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import EmailProvider from "next-auth/providers/email";
import GoogleProvider from "next-auth/providers/google";
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@ledger/db";
import { apiKeys, users } from "@ledger/db/schema";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
  throw new Error("Missing Google OAuth environment variables.");
}

const emailServer = process.env.EMAIL_SERVER;
const emailFrom = process.env.EMAIL_FROM;

export const emailEnabled = Boolean(emailServer && emailFrom);

async function ensureUser(email: string) {
  await db.insert(users).values({ email }).onConflictDoNothing({
    target: users.email
  });

  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!row?.id) {
    throw new Error("Unable to resolve user id.");
  }

  return row.id;
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret
    }),
    ...(emailEnabled
      ? [
          EmailProvider({
            server: emailServer as string,
            from: emailFrom as string
          })
        ]
      : [])
  ],
  pages: {
    signIn: "/signin"
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) {
        const userId = await ensureUser(user.email);
        token.userId = userId;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.userId) {
          session.user.id = token.userId as string;
        }
        if (token.email) {
          session.user.email = token.email as string;
        }
      }
      return session;
    }
  }
};

export class AuthRequiredError extends Error {
  constructor() {
    super("Authentication required.");
    this.name = "AuthRequiredError";
  }
}

const PAT_PREFIX = "ledger_pat_";

function hashPatToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generatePatToken() {
  const token = `${PAT_PREFIX}${randomBytes(32).toString("base64url")}`;
  return { token, hash: hashPatToken(token) };
}

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") || "";
  const [scheme, ...rest] = header.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== "bearer") return null;
  const token = rest.join(" ").trim();
  return token || null;
}

type AuthContext = {
  userId: string;
  mode: "session" | "pat";
};

export async function getAuthContext(request: Request): Promise<AuthContext> {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    return { userId: session.user.id, mode: "session" };
  }

  const bearer = getBearerToken(request);
  if (!bearer || !bearer.startsWith(PAT_PREFIX)) {
    throw new AuthRequiredError();
  }

  const tokenHash = hashPatToken(bearer);
  const [row] = await db
    .select({ id: apiKeys.id, userId: apiKeys.userId })
    .from(apiKeys)
    .where(and(eq(apiKeys.tokenHash, tokenHash), isNull(apiKeys.revokedAt)))
    .limit(1);

  if (!row) {
    throw new AuthRequiredError();
  }

  void db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, row.id))
    .catch(() => {});

  return { userId: row.userId, mode: "pat" };
}

type RequireUserOptions = {
  onUnauthenticated?: "redirect" | "throw";
};

export async function requireUser(options: RequireUserOptions = {}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.email) {
    if (options.onUnauthenticated === "throw") {
      throw new AuthRequiredError();
    }

    redirect("/signin");
  }

  return {
    userId: session.user.id,
    email: session.user.email
  };
}
