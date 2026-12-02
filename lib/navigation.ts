"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { hrefFor, pageByKey } from "./modules";
import { useMe, useShell } from "./api/queries";

/** Navigate by API slug ("payment-rails") or page slug. */
export function useGo() {
  const router = useRouter();
  return useCallback(
    (keyOrSlug: string) => {
      const target = pageByKey(keyOrSlug);
      if (target) router.push(hrefFor(target));
    },
    [router],
  );
}

/** The environment the backend reports (e.g. "Demonstration"). */
export function useEnvironment() {
  return useShell().data?.footer.environment || "";
}

/** Permissions that allow writes. Roles without any (Executive Admin, Read-only Auditor) get 403 on writes. */
const WRITE_PERMISSIONS = ["act", "approve", "admin"];

/** True when the signed-in role can't change records. Row buttons are already filtered by the server. */
export function useReadOnly() {
  const me = useMe();
  return !!me.data && !me.data.permissions.some((p) => WRITE_PERMISSIONS.includes(p));
}
