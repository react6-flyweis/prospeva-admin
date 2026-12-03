"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useDemoAction, useDemoExit, useShell } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";

/**
 * Shown in demo sessions (`demoBar` from /shell). The acting role switches the virtual identity, so one
 * person can request a change as one role and review it as another (maker-checker).
 */
export function DemoBar() {
  const bar = useShell().data?.demoBar;
  const action = useDemoAction();
  const exit = useDemoExit();
  if (!bar) return null;
  const busy = action.isPending || exit.isPending;

  return (
    <div className="demo-banner" role="note">
      <div className="demo-banner-text">
        <b>{bar.label}</b>
        <span>{bar.notice}</span>
      </div>
      <div className="demo-banner-controls">
        {bar.actingRoles.length > 0 && (
          <label className="flex items-center gap-2 text-[13px] whitespace-nowrap">
            Acting as
            <Select value={bar.actingRole} onValueChange={(role) => action.mutate({ kind: "role", role })} disabled={busy}>
              <SelectTrigger size="sm" className="min-w-32 bg-white" aria-label="Demo acting role">
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                {bar.actingRoles.map((r) => (
                  <SelectItem key={r} value={r}>
                    {humanize(r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              {action.isPending && action.variables?.kind === "reset" && <Spinner />}
              Reset demo
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the demo?</AlertDialogTitle>
              <AlertDialogDescription>Every change made in this demo session is removed and the sample data comes back.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => action.mutate({ kind: "reset" })}>Reset demo</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="outline" size="sm" onClick={() => exit.mutate()} disabled={busy}>
          {exit.isPending && <Spinner />}
          {bar.exit?.label || "Exit demo"}
        </Button>
      </div>
    </div>
  );
}
