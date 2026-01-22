import { z } from "zod";

export const CaptureTypeSchema = z.enum(["note", "decision", "task", "quote"]);
export type CaptureType = z.infer<typeof CaptureTypeSchema>;

export const SourceCitationSchema = z.object({
  captureId: z.string().uuid(),
  title: z.string().min(1),
  url: z.string().url().nullable().optional(),
  sourceDomain: z.string().min(1).nullable().optional(),
  excerpt: z.string().min(1)
});
export type SourceCitation = z.infer<typeof SourceCitationSchema>;

export const CaptureSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  projectId: z.string().uuid().nullable().optional(),
  type: CaptureTypeSchema,
  title: z.string().min(1),
  url: z.string().url().nullable().optional(),
  sourceDomain: z.string().min(1).nullable().optional(),
  contentText: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});
export type Capture = z.infer<typeof CaptureSchema>;

export const ProjectSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().min(1),
  createdAt: z.string().datetime()
});
export type Project = z.infer<typeof ProjectSchema>;

export const AskRequestSchema = z.object({
  userId: z.string().uuid(),
  projectId: z.string().uuid().nullable().optional(),
  question: z.string().min(1),
  topK: z.number().int().positive().max(20).optional()
});
export type AskRequest = z.infer<typeof AskRequestSchema>;

export const AskResponseSchema = z.object({
  answer: z.string().min(1),
  citations: z.array(SourceCitationSchema)
});
export type AskResponse = z.infer<typeof AskResponseSchema>;
