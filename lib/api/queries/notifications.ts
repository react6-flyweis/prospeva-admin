"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { endpoints } from "../endpoints";
import { useTablePrefsStore } from "@/lib/stores/table-prefs";
import { errorToast, qk } from "./core";

const NOTIFICATIONS = ["notifications"] as const;

/** The signed-in staff's notifications; loaded when the bell opens. */
export const useNotifications = (enabled: boolean) => useQuery({ queryKey: NOTIFICATIONS, queryFn: endpoints.notifications, enabled });

/** Marks one notification read (`id`) or all of them (no id); the bell's unread count comes from /shell. */
export function useReadNotifications() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id?: string) => (id ? endpoints.readNotification(id) : endpoints.readAllNotifications()),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: NOTIFICATIONS }), client.invalidateQueries({ queryKey: qk.shell })]),
    onError: errorToast,
  });
}

const SAVE_DELAY_MS = 800;

/**
 * Keeps a module table's page size and hidden columns in step with GET/PUT/DELETE /tablePreferences/:slug,
 * so they follow the user between browsers. The local store stays the source the table reads; the server's
 * saved choices are applied once when the table opens, and later changes are saved back (reset deletes them).
 * Best effort: failures are ignored and the local choices still apply.
 */
export function useTablePrefsSync(tableId: string, module: string, group: string | undefined, columnKeys: string[] | undefined) {
  const keys = columnKeys?.join(",") ?? "";
  const server = useQuery({
    queryKey: ["tablePreferences", module, group ?? "main"],
    queryFn: () => endpoints.tablePreferences(module, group),
    enabled: !!keys,
    staleTime: Infinity,
  });
  const local = useTablePrefsStore((s) => s.tables[tableId]);
  /** The last state known to match the server; null until the server's choices are applied. */
  const synced = useRef<string | null>(null);

  const bodyOf = (prefs: typeof local) =>
    prefs ? { visibleColumns: keys.split(",").filter((k) => prefs.columns[k] !== false), rowsPerPage: prefs.pageSize, group } : null;

  // Apply the server's saved choices once.
  useEffect(() => {
    if (synced.current !== null || !server.data || !keys) return;
    const s = server.data;
    const store = useTablePrefsStore.getState();
    if (s.customized) {
      const visible = new Set(s.visibleColumns);
      store.setColumns(tableId, Object.fromEntries(keys.split(",").filter((k) => !visible.has(k)).map((k) => [k, false])));
      if (s.rowsPerPage) store.setPageSize(tableId, s.rowsPerPage);
    }
    synced.current = JSON.stringify(bodyOf(useTablePrefsStore.getState().tables[tableId]));
    // bodyOf only reads keys and group, which are dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server.data, keys, tableId, group]);

  // Save later changes.
  useEffect(() => {
    if (synced.current === null) return;
    const body = bodyOf(local);
    const sig = JSON.stringify(body);
    if (sig === synced.current) return;
    const t = setTimeout(() => {
      synced.current = sig;
      const call = body ? endpoints.saveTablePreferences(module, body) : endpoints.resetTablePreferences(module, group);
      call.catch(() => undefined);
    }, SAVE_DELAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local, keys, module, group]);
}
