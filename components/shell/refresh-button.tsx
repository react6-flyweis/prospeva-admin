"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useRefreshData } from "@/lib/api/queries";

/** Top bar: asks the server to refresh (`POST /refresh`), then reloads every screen's data. */
export function RefreshButton() {
  const refresh = useRefreshData();
  return (
    <Button variant="ghost" size="icon" disabled={refresh.isPending} onClick={() => refresh.mutate()} aria-label="Refresh data" title="Refresh data">
      {refresh.isPending ? <Spinner /> : <RefreshCw />}
    </Button>
  );
}
