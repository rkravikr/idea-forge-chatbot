"use client";

import { useSearchParams } from "next/navigation";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import type { BrainstormMode } from "@/types";

const VALID_MODES = new Set<BrainstormMode>([
  "freeform",
  "scamper",
  "sixhats",
  "shower",
]);

export function ChatWorkspaceFromQuery() {
  const searchParams = useSearchParams();
  const prompt = searchParams.get("prompt");
  const rawMode = searchParams.get("mode") as BrainstormMode | null;
  const mode = rawMode && VALID_MODES.has(rawMode) ? rawMode : null;

  return (
    <ChatWorkspace
      key={`new-${mode ?? "freeform"}`}
      sessionId={null}
      initialDraft={prompt ?? ""}
      initialMode={mode}
    />
  );
}
