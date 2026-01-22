-- Add case-insensitive unique constraint on project names per user
CREATE UNIQUE INDEX "projects_user_name_unique" ON "projects" ("user_id", lower("name"));
