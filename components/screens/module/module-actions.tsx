"use client";

import { Button } from "@/components/ui/button";
import type { Screen, ScreenAction } from "@/lib/api/schemas";
import { useWorkspaceActionKeys } from "@/lib/api/queries";
import { useGo } from "@/lib/navigation";
import { useSheet } from "@/lib/use-sheet";
import { useUI } from "@/lib/stores/ui";
import { ScreenActionSheet } from "./screen-action-sheet";

/**
 * The screen's buttons. Links navigate and AI actions open ProspevaAI. Keys the screen's workspace takes open
 * the workspace sheet (a review request); any other action opens a sheet that calls the API.
 * `skip` lists action keys a screen's extras handle with their own forms.
 */
export function ActionStrip({ screen, skip = [] }: { screen: Screen; skip?: string[] }) {
  const go = useGo();
  const openAI = useUI((s) => s.openAI);
  const openWorkspace = useUI((s) => s.openWorkspace);
  const wsKeys = useWorkspaceActionKeys(screen.slug);
  const sheet = useSheet<ScreenAction>();
  const actions = screen.actions.filter((a) => !skip.includes(a.key));
  if (!actions.length) return null;
  const hasPrimary = actions.some((x) => x.primary);
  const run = (a: ScreenAction) => {
    if (a.kind === "link" && a.target) go(a.target);
    else if (a.kind === "ai") openAI({ prompt: a.label, label: a.label });
    else if (wsKeys.data?.has(a.key)) openWorkspace({ screen: screen.slug, action: a.key });
    else sheet.show(a);
  };
  return (
    <>
      <div className="action-strip">
        {actions.map((a, i) => {
          const direct = a.kind === "link" || a.kind === "ai";
          // Until the workspace keys are known it isn't clear where the button goes.
          const deciding = !direct && wsKeys.isPending;
          // A route with a :param needs a specific row, so it can't run from the screen (the workspace picks one itself).
          const needsRow = a.kind === "route" && !!a.route?.includes("/:") && !wsKeys.data?.has(a.key);
          return (
            <Button
              key={a.key}
              variant={a.primary || (i === 0 && !hasPrimary) ? "default" : "outline"}
              disabled={needsRow || deciding}
              title={needsRow ? "Run this from a record." : undefined}
              onClick={() => run(a)}
            >
              {a.label}
            </Button>
          );
        })}
      </div>
      {sheet.item && <ScreenActionSheet key={sheet.key} open={sheet.open} screen={screen} action={sheet.item} onClose={sheet.close} />}
    </>
  );
}
