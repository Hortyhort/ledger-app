CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "capture_type" AS ENUM ('note', 'decision', 'task', 'quote');

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");

CREATE TABLE "projects" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "captures" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "project_id" uuid REFERENCES "projects"("id") ON DELETE SET NULL,
  "type" "capture_type" NOT NULL,
  "title" text NOT NULL,
  "url" text,
  "source_domain" text,
  "content_text" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX "captures_user_created_at_idx" ON "captures" ("user_id", "created_at" DESC);
CREATE INDEX "captures_user_project_idx" ON "captures" ("user_id", "project_id");
