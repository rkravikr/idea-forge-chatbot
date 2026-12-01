"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/lib/router";
import { AlertCircle, Loader2 } from "lucide-react";
import { ChatInput } from "@/components/chat/ChatInput";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { WorkspaceTopEdge } from "@/components/layout/WorkspaceTopEdge";
import type { BrainstormMode, Message } from "@/types";

const STARTER_TOPICS = [
  {
    label: "Micro-SaaS for carbon tracking",
    prompt:
      "Brainstorm 5 B2B micro-SaaS products for automated carbon footprint tracking.",
  },
  {
    label: "Local-first AI dev automations",
    prompt:
      "Generate 5 local-first developer workflow automations powered by open AI.",
  },
  {
    label: "Technical storytelling series",
    prompt:
      "Design a 5-part technical storytelling series for software engineers.",
  },
];

interface ChatAreaProps {
  messages: Message[];
  isLoadingHistory: boolean;
  isStreaming: boolean;
  selectedModel?: string;
  initialDraft?: string;
  error?: string | null;
  activeMode?: BrainstormMode;
  templateName?: string | null;
  showTopEdge?: boolean;
  canExtract?: boolean;
  extractingMessageId?: string | null;
  extractedMessageStatus?: Record<string, string>;
  sessionIdeasHref?: string | null;
  onExtractMessageIdeas?: (messageId: string) => void;
  onSend?: (message: string) => void | Promise<void>;
  onStop?: () => void;
  onSelectStarter: (prompt: string) => void;
  onSelectMode?: (mode: BrainstormMode) => void;
  onOpenTemplates?: () => void;
}

export function ChatArea({
  messages,
  isLoadingHistory,
  isStreaming,
  selectedModel = "auto",
  initialDraft = "",
  error = null,
  activeMode = "freeform",
  templateName = null,
  showTopEdge = true,
  canExtract = false,
  extractingMessageId = null,
  extractedMessageStatus = {},
  sessionIdeasHref = null,
  onExtractMessageIdeas,
  onSend,
  onStop,
  onSelectStarter,
  onSelectMode,
  onOpenTemplates,
}: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isStreaming]);

  if (isLoadingHistory) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center p-8">
        <div className="flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-xs text-muted-foreground shadow-2xs">
          <Loader2 className="size-3.5 animate-spin text-foreground" />
          <span>Loading conversation...</span>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex min-h-full w-full flex-col">
        {showTopEdge && <WorkspaceTopEdge />}

        <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-6 sm:px-8">
          <div className="w-full max-w-4xl space-y-7">
            <div className="space-y-3 text-center">
              {templateName && (
                <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <span>Template · {templateName}</span>
                </div>
              )}

              <h1 className="font-display text-3xl font-semibold leading-tight tracking-[-0.03em] text-foreground sm:text-5xl">
                {templateName
                  ? `Spark with ${templateName}`
                  : "What are you building?"}
              </h1>

              {templateName && (
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  Run Step 1 above or drop your first thought below to begin.
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-500 dark:text-red-400" />
                  <span>{error}</span>
                </div>
                {error.toLowerCase().includes("openrouter_api_key") && (
                  <Link
                    href="/settings?section=models"
                    className="shrink-0 rounded-full border border-red-500/50 bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground hover:opacity-90"
                  >
                    Add API Key
                  </Link>
                )}
              </div>
            )}

            <ChatInput
              variant="hero"
              initialDraft={initialDraft}
              onSend={onSend ?? onSelectStarter}
              onStop={onStop}
              isStreaming={isStreaming}
              selectedModel={selectedModel}
              activeMode={activeMode}
              onSelectMode={onSelectMode}
              onOpenTemplates={onOpenTemplates}
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              {STARTER_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => onSelectStarter(topic.prompt)}
                  className="rounded-full border border-border/80 bg-secondary/45 px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-secondary hover:text-foreground sm:text-[13px]"
                >
                  {topic.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-5 overflow-x-hidden px-3 py-5 sm:px-8 sm:py-6">
      {messages.map((msg, index) => {
        const isLastAssistant =
          isStreaming &&
          msg.role === "assistant" &&
          index === messages.length - 1;
        return (
          <MessageBubble
            key={msg.id}
            message={msg}
            isStreamingHere={isLastAssistant}
            canExtract={canExtract}
            isExtractingHere={extractingMessageId === msg.id}
            extractedNotice={extractedMessageStatus[msg.id] ?? null}
            sessionIdeasHref={sessionIdeasHref}
            onExtractIdeas={onExtractMessageIdeas}
          />
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
