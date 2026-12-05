"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextSkeleton } from "@/components/common/skeletons";
import { useOpsHub, useScreen } from "@/lib/api/queries";
import { hrefFor, type PageDef } from "@/lib/modules";

export function PageHead({
  page,
  previous,
  onRefresh,
  onAI,
}: {
  page: PageDef | undefined;
  /** The page visited before this one, for the "Back to" link. */
  previous?: PageDef;
  onRefresh: () => void;
  onAI: () => void;
}) {
  const router = useRouter();
  // Overview and ProspevaAI load their own screen data; the shared cache gives the subtitle for free.
  // Operations Center has its own hub response (not the generic screen shape).
  const isOps = page?.key === "operations";
  const hasScreen = !!page?.key && page.key !== "overview" && page.key !== "prospeva-ai" && !isOps;
  const summary = useScreen(hasScreen ? page.key : null);
  const ops = useOpsHub(isOps);
  const title = page?.name ?? "Page not found";
  const subtitle = page?.key === "overview" ? "Prospeva Control Plane home." : isOps ? (ops.data?.subtitle ?? "") : (summary.data?.subtitle ?? "");
  return (
    <div className="page-head">
      <div>
        <div className="breadcrumbs">
          {previous && previous.slug !== page?.slug && (
            <Button variant="link" className="h-auto min-h-0 p-0 text-[14px]" onClick={() => router.push(hrefFor(previous))}>
              <ArrowLeft size={14} aria-hidden="true" />
              Back to {previous.name}
            </Button>
          )}
          <span>Admin / {title}</span>
        </div>
        <h1>{title}</h1>
        {(hasScreen && summary.isPending) || (isOps && ops.isPending) ? <TextSkeleton /> : <p>{subtitle}</p>}
      </div>
      <div className="head-actions">
        <Button variant="outline" onClick={onRefresh}>
          <RefreshCw size={16} />
          Refresh
        </Button>
        <Button onClick={onAI}>
          <Sparkles size={16} />
          Ask ProspevaAI
        </Button>
      </div>
    </div>
  );
}
