"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Flame, Sparkles } from "lucide-react";
import { ChatArea } from "@/components/chat/ChatArea";
import { ChatInput } from "@/components/chat/ChatInput";
import { FrameworkSelector } from "@/components/frameworks/FrameworkSelector";
import { ScamperGuide } from "@/components/frameworks/ScamperGuide";
import { SixHatsGuide } from "@/components/frameworks/SixHatsGuide";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";
import { TemplateStepsGuide } from "@/components/templates/TemplateStepsGuide";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/hooks/useChat";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import { extractSessionIdeas } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

interface ChatWorkspaceProps {
  sessionId?: string | null;
  initialDraft?: string;
  initialMode?: BrainstormMode | null;
}

export function ChatWorkspace({
  sessionId = null,
  initialDraft = "",
  initialMode = null,
}: ChatWorkspaceProps) {
  const router = useRouter();
  const { selectedModel } = useModels();
  const { refreshSessions, updateSessionFramework } = useSession();
  const { setPickerOpen } = useTemplates();
  const [autoExtract, setAutoExtract] = useState(true);
  const [extractingMessageId, setExtractingMessageId] = useState<string | null>(
    null
  );
  const [extractedMessageStatus, setExtractedMessageStatus] = useState<
    Record<string, string>
  >({});

  const runMessageExtraction = useCallback(
    async (targetSessionId: string, messageId: string) => {
      setExtractingMessageId(messageId);
      try {
        const res = await extractSessionIdeas(targetSessionId, {
          message_id: messageId,
          model: selectedModel,
        });
        const label =
          res.created_count > 0
            ? `+${res.created_count} idea${res.created_count === 1 ? "" : "s"} saved`
            : res.skipped_duplicates > 0
              ? "Already saved to board"
              : "No distinct ideas found";
        setExtractedMessageStatus((prev) => ({ ...prev, [messageId]: label }));
        if (res.created_count > 0) {
          void refreshSessions();
        }
      } catch {
        setExtractedMessageStatus((prev) => ({
          ...prev,
          [messageId]: "Extraction skipped",
        }));
      } finally {
        setExtractingMessageId((prev) => (prev === messageId ? null : prev));
      }
    },
    [refreshSessions, selectedModel]
  );

  const handleAssistantMessageComplete = useCallback(
    (payload: { sessionId: string; messageId: string }) => {
      if (!autoExtract) return;
      void runMessageExtraction(payload.sessionId, payload.messageId);
    },
    [autoExtract, runMessageExtraction]
  );

  const handleSessionCreated = useCallback(
    (newSessionId: string) => {
      void refreshSessions();
      router.replace(`/chat/${newSessionId}`);
    },
    [refreshSessions, router]
  );

  const {
    sessionId: activeSessionId,
    sessionTitle,
    framework,
    activeMode,
    scamperStep,
    setScamperStep,
    thinkingHat,
    setThinkingHat,
    applyLocalMode,
    templateName,
    templateSteps,
    activeTemplateStep,
    setActiveTemplateStep,
    messages,
    isLoadingHistory,
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
  } = useChat({
    initialSessionId: sessionId,
    initialMode,
    selectedModel,
    onSessionCreated: handleSessionCreated,
    onAssistantMessageComplete: handleAssistantMessageComplete,
  });

  const handleModeChange = useCallback(
    async (mode: BrainstormMode) => {
      applyLocalMode(mode);
      if (activeSessionId) {
        try {
          if (mode === "shower") {
            await updateSessionFramework(activeSessionId, "freeform", {
              mode: "shower",
            });
          } else {
            await updateSessionFramework(activeSessionId, mode, {
              mode: null,
            });
          }
        } catch {
          // Non-blocking: local selection remains active for next turn
        }
      }
    },
    [activeSessionId, applyLocalMode, updateSessionFramework]
  );

  const handleSend = useCallback(
    async (
      text: string,
      opts?: { templateStep?: number | null; frameworkStep?: string | number | null }
    ) => {
      await sendMessage(text, opts);
      void refreshSessions();
    },
    [refreshSessions, sendMessage]
  );

  const currentModeValue: BrainstormMode =
    activeMode === "shower" ? "shower" : framework;

  const frameworkLabel =
    framework === "template" && templateName
      ? `Template · ${templateName}`
      : activeMode === "shower"
        ? "Idea Shower"
        : framework === "scamper"
          ? "SCAMPER"
          : framework === "sixhats"
            ? "Six Hats"
            : "Freeform";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {activeSessionId && (
        <div className="shrink-0">
          <SessionWorkspaceBar
            sessionId={activeSessionId}
            title={sessionTitle ?? "Brainstorming Session"}
            frameworkLabel={frameworkLabel}
            frameworkControl={
              <FrameworkSelector
                value={currentModeValue}
                disabled={isStreaming}
                onChange={(mode) => void handleModeChange(mode)}
              />
            }
            extraActions={
              <button
                type="button"
                onClick={() => setAutoExtract((prev) => !prev)}
                title="Automatically extract discrete ideas after each AI response"
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition-colors",
                  autoExtract
                    ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                <Sparkles className="size-3" />
                <span className="hidden sm:inline">
                  Auto-extract: {autoExtract ? "On" : "Off"}
                </span>
              </button>
            }
          />
        </div>
      )}

      {framework === "scamper" && (
        <div className="shrink-0">
          <ScamperGuide
            activeKey={scamperStep}
            isStreaming={isStreaming}
            onSelectStep={setScamperStep}
            onApplyStep={(step) =>
              void handleSend(
                `Apply SCAMPER Step ${step.step} (${step.key} — ${step.title}): ${step.question}`,
                { frameworkStep: step.key }
              )
            }
          />
        </div>
      )}

      {framework === "sixhats" && (
        <div className="shrink-0">
          <SixHatsGuide
            activeHatId={thinkingHat}
            isStreaming={isStreaming}
            onSelectHat={setThinkingHat}
            onApplyHat={(hat) =>
              void handleSend(
                `Switch to the ${hat.name} (${hat.focus}): ${hat.prompt}`,
                { frameworkStep: hat.id }
              )
            }
          />
        </div>
      )}

      {framework === "freeform" && activeMode === "shower" && (
        <div className="shrink-0 border-b border-border bg-card/85 px-4 py-2 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-foreground">
              <Flame className="size-3.5 text-amber-500" />
              <span className="font-medium">Idea Shower Mode</span>
              <span className="hidden text-muted-foreground sm:inline">
                — Rapid, unfiltered burst ideation
              </span>
            </div>
            <Badge
              variant="outline"
              className="h-4 rounded-full border-amber-500/40 bg-amber-500/10 px-2 font-mono text-[10px] text-amber-700 dark:text-amber-300"
            >
              Temp 1.0
            </Badge>
          </div>
        </div>
      )}

      {framework === "template" &&
        templateName &&
        templateSteps &&
        templateSteps.length > 0 && (
          <div className="shrink-0">
            <TemplateStepsGuide
              templateName={templateName}
              steps={templateSteps}
              activeStep={activeTemplateStep}
              isStreaming={isStreaming}
              onSelectStep={setActiveTemplateStep}
              onRunStep={(step) =>
                void handleSend(
                  `Let's work on Step ${step.step} (${step.title}): ${step.prompt}`,
                  { templateStep: step.step }
                )
              }
            />
          </div>
        )}

      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <ChatArea
          messages={messages}
          isLoadingHistory={isLoadingHistory}
          isStreaming={isStreaming}
          selectedModel={selectedModel}
          initialDraft={initialDraft}
          error={error}
          activeMode={currentModeValue}
          templateName={templateName}
          canExtract={Boolean(activeSessionId)}
          extractingMessageId={extractingMessageId}
          extractedMessageStatus={extractedMessageStatus}
          sessionIdeasHref={
            activeSessionId
              ? `/ideas/${encodeURIComponent(activeSessionId)}`
              : null
          }
          onExtractMessageIdeas={(messageId) => {
            if (activeSessionId) {
              void runMessageExtraction(activeSessionId, messageId);
            }
          }}
          onSend={(text) => void handleSend(text)}
          onStop={stopStreaming}
          onSelectStarter={(prompt) => void handleSend(prompt)}
          onSelectMode={(mode) => void handleModeChange(mode)}
          onOpenTemplates={() => setPickerOpen(true)}
        />
      </div>

      {(messages.length > 0 || isLoadingHistory) && (
        <div className="shrink-0 border-t border-border bg-background/85 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto w-full max-w-3xl space-y-2.5">
            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:text-red-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-500 dark:text-red-400" />
                  <span>{error}</span>
                </div>
                {activeSessionId && (
                  <Link
                    href="/chat"
                    className="shrink-0 rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-700 hover:bg-red-500/25 dark:text-red-100"
                  >
                    New Chat
                  </Link>
                )}
              </div>
            )}

            <ChatInput
              variant="docked"
              onSend={(text) => void handleSend(text)}
              onStop={stopStreaming}
              isStreaming={isStreaming}
              selectedModel={selectedModel}
            />
          </div>
        </div>
      )}
    </div>
  );
}
