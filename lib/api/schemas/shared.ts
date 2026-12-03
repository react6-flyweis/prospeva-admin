import { z } from "zod";

// Helpers shared by the schema files.

export const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
/** Optional text the API sometimes sends as null. */
export const optText = z
  .string()
  .nullish()
  .transform((v) => v ?? undefined);
/** An array that drops items not matching `item` instead of failing (e.g. audit-log metrics arrive as raw Mongoose internals). */
export const lenientArray = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(z.unknown())
    .default([])
    .transform((xs) => xs.flatMap((x) => {
      const r = item.safeParse(x);
      return r.success ? [r.data as z.output<T>] : [];
    }));

/** A paginated list as the API sends it (`docs` plus page counts). */
export const paginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    docs: z.array(item),
    totalDocs: z.number().default(0),
    page: z.number().default(1),
    totalPages: z.number().default(1),
  });

/** A server-generated export: CSV text to save as a file. */
export const exportFileSchema = z.object({
  filename: z.string().default("export.csv"),
  mime: z.string().default("text/csv"),
  rowCount: z.number().default(0),
  content: z.string(),
});
export type ExportFile = z.infer<typeof exportFileSchema>;

/** A paged list plus the server's summary line ("3 records · Page 1 of 1") and empty-state text. */
export const listPageSchema = <T extends z.ZodTypeAny>(item: T) =>
  paginatedSchema(item).extend({
    summary: z.string().nullish().transform((v) => v ?? ""),
    empty: z.string().nullish().transform((v) => v ?? undefined),
  });
export type ListPage<T> = { docs: T[]; totalDocs: number; page: number; totalPages: number; summary: string; empty?: string };

/** An unpaged list (`{ sessions: [...] }`, `{ exports: [...] }`) wrapped as one page, so list components treat both alike. */
export const arrayPageSchema = <T extends z.ZodTypeAny>(key: string, item: T) =>
  z.object({ [key]: z.array(item).default([]), empty: z.string().nullish() }).transform(
    (v): ListPage<z.output<T>> => {
      const docs = (v[key] ?? []) as z.output<T>[];
      return { docs, totalDocs: docs.length, page: 1, totalPages: 1, summary: "", empty: (v.empty as string | null | undefined) ?? undefined };
    },
  );

/** Text the API may send as null or leave out → "". */
export const text = z.string().nullish().transform((v) => v ?? "");
