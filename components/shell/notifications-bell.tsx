"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useNotifications, useReadNotifications, useShell } from "@/lib/api/queries";
import type { StaffNotification } from "@/lib/api/schemas";
import { useGo } from "@/lib/navigation";
import { when } from "@/components/screens/details/detail-row";

/** The top bar bell: unread count from /shell; opening it lists notifications, each linking to its screen. */
export function NotificationsBell() {
  const go = useGo();
  const shell = useShell();
  const unread = shell.data?.notifications.unread ?? 0;
  const [open, setOpen] = useState(false);
  const list = useNotifications(open);
  const read = useReadNotifications();

  const openItem = (n: StaffNotification) => {
    if (!n.read) read.mutate(n.id);
    if (n.link) {
      setOpen(false);
      go(n.link);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="icon-btn ml-auto" aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}>
          <Bell size={20} />
          {!!unread && <span aria-hidden="true">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <b className="text-[14px]">Notifications</b>
          <Button variant="link" size="sm" className="h-auto p-0" disabled={!unread || read.isPending} onClick={() => read.mutate(undefined)}>
            {read.isPending && <Spinner />}
            Mark all read
          </Button>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {list.error && !list.data && <ErrorState message={list.error.message} onRetry={() => list.refetch()} />}
          {!list.data && !list.error && <RecordsSkeleton rows={3} label="Loading notifications…" />}
          {list.data && !list.data.notifications.length && <p className="muted m-0 p-3">No notifications.</p>}
          {list.data && (
            <ul className="m-0 list-none p-0">
              {list.data.notifications.map((n) => (
                <li key={n.id} className="border-b last:border-b-0">
                  <button type="button" className="grid w-full gap-0.5 px-3 py-2 text-left hover:bg-[#f2f5f9]" onClick={() => openItem(n)}>
                    <span className={`text-[13px] ${n.read ? "text-[#67758b]" : "font-bold text-[#15273f]"}`}>
                      {!n.read && <span className="sr-only">Unread: </span>}
                      {n.title}
                    </span>
                    {n.body && <span className="text-[12px] text-[#445971]">{n.body}</span>}
                    <span className="text-[11px] text-[#67758b]">{when(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
