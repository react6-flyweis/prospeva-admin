"use client";

import { request } from "../client";
import { aiThreadDetailSchema, aiThreadsSchema, anySchema } from "../schemas";
import { data, enc } from "./core";

/** ProspevaAI: each ask is saved as a thread. */
export const aiEndpoints = {
  aiThreads: () => data(request("GET", "/prospeva-ai/threads", { schema: aiThreadsSchema })),
  aiThread: (id: string) => data(request("GET", `/prospeva-ai/threads/${enc(id)}`, { schema: aiThreadDetailSchema })),
  deleteAiThread: (id: string) => request("DELETE", `/prospeva-ai/threads/${enc(id)}`, { schema: anySchema }),
};
