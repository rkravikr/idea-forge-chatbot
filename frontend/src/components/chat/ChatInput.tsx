"use client";

import { useState } from "react";
import { Send, Square } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ChatInputProps {
  onSend: (message: string) => void | Promise<void>;
  onStop?: () => void;
  isStreaming?: boolean;
  selectedModel: string;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  onStop,
  isStreaming = false,
  selectedModel,
  placeholder = "Describe your brainstorm topic, constraints, or ask to explore an angle...",
}: ChatInputProps) {
  const [draft, setDraft] = useState("");

  function submitDraft() {
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    setDraft("");
    void onSend(trimmed);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitDraft();
    }
  }

  return (
    <div className="rounded-[4px] border border-border bg-[#18181b]/95 p-3 glow-violet">
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
        disabled={isStreaming}
        placeholder={placeholder}
        aria-label="Brainstorm prompt input"
        className="min-h-[56px] max-h-40 resize-none border-0 bg-transparent p-0 text-sm text-foreground shadow-none placeholder:text-zinc-500 focus-visible:ring-0"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
          <span>Enter to send</span>
          <span>·</span>
          <span>Shift + Enter for newline</span>
          <Badge
            variant="outline"
            className="hidden sm:inline-flex h-4 rounded-[2px] border-emerald-500/35 bg-emerald-500/10 px-1.5 font-mono text-[10px] text-emerald-300"
          >
            Free-only: {selectedModel}
          </Badge>
        </div>

        {isStreaming ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onStop}
            className="h-7 rounded-[4px] border-red-500/40 bg-red-500/10 px-3 text-xs text-red-200 hover:bg-red-500/20"
          >
            <Square className="mr-1.5 size-3 fill-current" />
            Stop
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={!draft.trim()}
            onClick={submitDraft}
            className="h-7 rounded-[4px] bg-[#8b5cf6] px-3 text-xs text-white shadow-[0_0_12px_rgba(139,92,246,0.3)] hover:bg-[#7c3aed]"
          >
            <Send className="mr-1.5 size-3" />
            Send
          </Button>
        )}
      </div>
    </div>
  );
}
