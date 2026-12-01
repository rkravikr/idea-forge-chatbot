"use client";

import { useCallback, useState } from "react";
import { Link, useRouter } from "@/lib/router";
import { AlertCircle } from "lucide-react";
import { ChatArea } from "@/components/chat/ChatArea";
import { ChatInput } from "@/components/chat/ChatInput";
import { ScamperGuide } from "@/components/frameworks/ScamperGuide";
import { SixHatsGuide } from "@/components/frameworks/SixHatsGuide";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";
import { TemplateStepsGuide } from "@/components/templates/TemplateStepsGuide";
import { useChat } from "@/hooks/useChat";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import { extractSessionIdeas } from "@/lib/api";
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
  const { selectedModel, autoExtract } = useModels();
  const { refreshSessions, setLocalSessionTitle, updateSessionFramework } =
    useSession();
  const { setPickerOpen } = useTemplates();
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
    onSessionTitleChange: setLocalSessionTitle,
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
    <div className="relative isolate flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {/* Subtle moving ambient glow behind chat and composer canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="spur-ambient-orb-primary absolute -top-24 left-[14%] h-[420px] w-[520px] rounded-full blur-3xl" />
        <div className="spur-ambient-orb-secondary absolute -bottom-28 right-[12%] h-[380px] w-[480px] rounded-full blur-3xl" />
      </div>
      {activeSessionId && (
        <div className="shrink-0">
          <SessionWorkspaceBar
            sessionId={activeSessionId}
            title={sessionTitle ?? "Brainstorming Session"}
            frameworkLabel={
              framework === "template" ? frameworkLabel : "Freeform"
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
          showTopEdge={!activeSessionId}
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
        <div className="shrink-0 bg-gradient-to-t from-background/85 via-background/60 to-transparent px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-5">
          <div className="mx-auto w-full max-w-5xl space-y-2.5">
            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:text-red-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-500 dark:text-red-400" />
                  <span>{error}</span>
                </div>
                <div className="flex items-center gap-2">
                  {error.toLowerCase().includes("openrouter_api_key") && (
                    <Link
                      href="/settings?section=models"
                      className="shrink-0 rounded-full border border-red-500/50 bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground hover:opacity-90"
                    >
                      Add API Key
                    </Link>
                  )}
                  {activeSessionId && (
                    <Link
                      href="/chat"
                      className="shrink-0 rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-700 hover:bg-red-500/25 dark:text-red-100"
                    >
                      New Chat
                    </Link>
                  )}
                </div>
              </div>
            )}

            <ChatInput
              variant="docked"
              onSend={(text) => void handleSend(text)}
              onStop={stopStreaming}
              isStreaming={isStreaming}
              selectedModel={selectedModel}
              activeMode={currentModeValue}
              onSelectMode={(mode) => void handleModeChange(mode)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
