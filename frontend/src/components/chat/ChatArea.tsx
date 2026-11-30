"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { ChatInput } from "@/components/chat/ChatInput";
import { MessageBubble } from "@/components/chat/MessageBubble";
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
  error?: string | null;
  activeMode?: BrainstormMode;
  templateName?: string | null;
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
  error = null,
  activeMode = "freeform",
  templateName = null,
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
        <div className="flex items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-xs text-zinc-400">
          <Loader2 className="size-3.5 animate-spin text-[#a78bfa]" />
          <span>Loading conversation...</span>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="relative flex min-h-full w-full flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
        <div className="futuristic-grid pointer-events-none absolute inset-0 opacity-80" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8b5cf6]/[0.09] blur-[120px]" />

        <div className="relative z-10 w-full max-w-2xl space-y-6">
          <div className="space-y-3 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1 text-[11px] font-medium tracking-wide text-zinc-300 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
              <span>
                {templateName
                  ? `Template · ${templateName}`
                  : "Free-Only OpenRouter Studio"}
              </span>
            </div>

            <h1 className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
              {templateName
                ? `Spark with ${templateName}`
                : "What will we spark today?"}
            </h1>

            <p className="mx-auto max-w-lg text-sm leading-relaxed text-zinc-400">
              {templateName
                ? "Run Step 1 above or drop your first thought below to begin."
                : "Drop a raw thought, pick a thinking lens, or launch a structured spark."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <ChatInput
            variant="hero"
            onSend={onSend ?? onSelectStarter}
            onStop={onStop}
            isStreaming={isStreaming}
            selectedModel={selectedModel}
            activeMode={activeMode}
            onSelectMode={onSelectMode}
            onOpenTemplates={onOpenTemplates}
          />

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {STARTER_TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => onSelectStarter(topic.prompt)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-3.5 py-1.5 text-xs text-zinc-300 transition-all hover:border-[#8b5cf6]/45 hover:bg-[#8b5cf6]/10 hover:text-white"
              >
                <Sparkles className="size-3 text-[#a78bfa]" />
                <span>{topic.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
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
