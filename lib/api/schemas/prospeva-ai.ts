import { z } from "zod";
import { arrayPageSchema, optText, text } from "./shared";

// ProspevaAI: saved conversation threads. Built from live Render responses (Dec 2026).

export const aiThreadSchema = z.object({
  id: z.string(),
  capability: text,
  preview: text,
  messages: z.number().default(0),
  updatedAt: optText,
});
export type AIThread = z.infer<typeof aiThreadSchema>;
export const aiThreadsSchema = arrayPageSchema("threads", aiThreadSchema);

/** GET /prospeva-ai/threads/:id. Assistant messages also carry the data behind the answer; only the text is shown. */
export const aiThreadDetailSchema = z.object({
  id: z.string(),
  messages: z.array(z.object({ role: text, text, capability: optText, at: optText })).default([]),
});
