"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useStartDemo } from "@/lib/api/queries";

/**
 * Opens the sample workspace (`POST /demo/start`). Only shown when `DEMO_ENABLED`.
 * Floats in the corner, outside the sign-in layout, so removing it changes nothing else on the page.
 */
export function SampleWorkspace({ onDone }: { onDone: () => void }) {
  const demo = useStartDemo();
  const open = () => demo.mutate(undefined, { onSuccess: onDone, onError: (e) => toast.error(e.message) });
  return (
    <Card className="fixed right-4 bottom-4 z-40 w-64 gap-2 p-3 text-center shadow-lg">
      <Button variant="outline" size="sm" className="w-full" disabled={demo.isPending} onClick={open}>
        {demo.isPending && <Spinner />}
        {demo.isPending ? "Opening…" : "Open the sample workspace"}
      </Button>
      <p className="m-0 text-xs text-muted-foreground">Sample data only. Not available on every environment.</p>
    </Card>
  );
}
