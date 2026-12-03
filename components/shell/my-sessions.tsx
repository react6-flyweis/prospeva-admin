"use client";

import { Pill } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { useAuthSessions } from "@/lib/api/queries";

/** Short browser and OS from a user agent string ("Edge on Windows", "curl"). */
function device(ua?: string) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : ua.split(/[\s/]/)[0];
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

/** GET /auth/sessions: where this staff account is signed in. */
export function MySessions({ enabled }: { enabled: boolean }) {
  const sessions = useAuthSessions(enabled);
  if (sessions.error) return <p className="form-error">{sessions.error.message}</p>;
  if (!sessions.data) return <DetailsSkeleton rows={3} label="Loading your sessions…" />;
  if (!sessions.data.sessions.length) return <p className="muted mx-0">No active sessions.</p>;
  return (
    <ul className="m-0 grid list-none gap-2 p-0 text-[13px]">
      {sessions.data.sessions.map((s) => (
        <li key={s.sid} className="flex items-start justify-between gap-3 border-b pb-2">
          <span>
            <b>{device(s.userAgent)}</b>
            <span className="block text-[12px] text-[#728096]">
              {[s.ip, s.lastSeenAt && `last active ${new Date(s.lastSeenAt).toLocaleString()}`].filter(Boolean).join(" · ")}
            </span>
          </span>
          {s.current && <Pill tone="green">This session</Pill>}
        </li>
      ))}
    </ul>
  );
}
