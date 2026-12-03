"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import { Item } from "@/components/ui/item";
import { Pill } from "@/components/common/display";
import { AIScreenSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { AIThreads } from "./ai-threads";
import { useAIScreen } from "@/lib/api/queries";
import { useUI } from "@/lib/stores/ui";

/** ProspevaAI landing page: banner plus capability cards that open the AI sheet. */
export function AIScreen() {
  const openAI = useUI((s) => s.openAI);
  const res = useAIScreen();
  if (res.error) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <AIScreenSkeleton />;
  const c = res.data.copilot;
  return (
    <div className="ai-page">
      <div className="ai-hero">
        <div className="orb" aria-hidden="true">
          <Sparkles />
        </div>
        <div>
          <Pill tone="blue">{c.title}</Pill>
          <h2>{c.heading || res.data.title}</h2>
          <p>{c.body || res.data.subtitle}</p>
        </div>
      </div>
      <div className="ai-grid">
        {c.capabilities.map((cap) => (
          <Item key={cap.key} asChild className="block">
            <button
              disabled={!cap.available}
              onClick={() => openAI({ capability: cap.key, prompt: cap.description || cap.title, label: cap.title })}
            >
              <Sparkles aria-hidden="true" />
              <b>{cap.title}</b>
              <span>{cap.available ? cap.description : "Not available for your role."}</span>
              <ChevronRight aria-hidden="true" />
            </button>
          </Item>
        ))}
      </div>
      <AIThreads />
    </div>
  );
}
