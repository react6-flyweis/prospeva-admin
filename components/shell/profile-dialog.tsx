"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { useMe } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";

/** The signed-in staff member's account (GET /auth/me). Read-only: the API has no profile update route. */
export function ProfileDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const me = useMe();
  const s = me.data?.staff;
  const rows: [string, string | undefined][] = s
    ? [
        ["Name", s.fullName],
        ["Username", s.username],
        ["Email", s.email],
        ["Team", s.team],
        ["Role", s.displayRole || s.roleName],
        ["Scope", s.scope],
        ["Permissions", me.data!.permissions.map(humanize).join(", ")],
      ]
    : [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>My profile</DialogTitle>
          <DialogDescription>Your Admin Control staff account. Ask an administrator to change these details.</DialogDescription>
        </DialogHeader>
        {me.error && <p className="form-error">{me.error.message}</p>}
        {!s && !me.error && <DetailsSkeleton rows={5} label="Loading your account…" />}
        {s && (
          <div className="sheet-body p-0">
          <dl className="m-0">
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
