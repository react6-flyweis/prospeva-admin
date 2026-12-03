"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { useMe } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { ChangePasswordForm } from "./change-password";
import { MySessions } from "./my-sessions";

/** The signed-in staff member: account details (read-only; no profile update route), password change, and sessions. */
export function ProfileDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const me = useMe();
  const s = me.data?.staff;
  const demo = !!(s?.isDemo || me.data?.session.demo);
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
          <DialogDescription>Your Admin Control staff account. Ask an administrator to change your details or role.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="account">
          <TabsList>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="password">Password</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
          </TabsList>
          <TabsContent value="account">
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
          </TabsContent>
          <TabsContent value="password">
            <ChangePasswordForm disabled={demo} />
          </TabsContent>
          <TabsContent value="sessions">
            <MySessions enabled={open} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
