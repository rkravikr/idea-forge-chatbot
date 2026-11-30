"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { ChatArea } from "@/components/chat/ChatArea";
import { ChatInput } from "@/components/chat/ChatInput";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";
import { TemplateStepsGuide } from "@/components/templates/TemplateStepsGuide";
import { useChat } from "@/hooks/useChat";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";

interface ChatWorkspaceProps {
  sessionId?: string | null;
}

export function ChatWorkspace({ sessionId = null }: ChatWorkspaceProps) {
  const router = useRouter();
  const { selectedModel } = useModels();
  const { refreshSessions } = useSession();
  const { setPickerOpen } = useTemplates();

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
    selectedModel,
    onSessionCreated: handleSessionCreated,
  });

  const handleSend = useCallback(
    async (text: string, stepOverride?: number | null) => {
      await sendMessage(text, { templateStep: stepOverride });
      void refreshSessions();
    },
    [refreshSessions, sendMessage]
  );

  const frameworkLabel =
    framework === "template" && templateName
      ? `Template · ${templateName}`
      : framework === "scamper"
        ? "SCAMPER"
        : framework === "sixhats"
          ? "Six Hats"
          : "Freeform";

  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="flex flex-1 flex-col">
        {activeSessionId && (
          <SessionWorkspaceBar
            sessionId={activeSessionId}
            title={sessionTitle ?? "Brainstorming Session"}
            frameworkLabel={frameworkLabel}
          />
        )}

        {templateName && templateSteps && templateSteps.length > 0 && (
          <TemplateStepsGuide
            templateName={templateName}
            steps={templateSteps}
            activeStep={activeTemplateStep}
            isStreaming={isStreaming}
            onSelectStep={setActiveTemplateStep}
            onRunStep={(step) =>
              void handleSend(
                `Let's work on Step ${step.step} (${step.title}): ${step.prompt}`,
                step.step
              )
            }
          />
        )}

        <div className="flex-1 overflow-y-auto">
          <ChatArea
            messages={messages}
            isLoadingHistory={isLoadingHistory}
            isStreaming={isStreaming}
            templateName={templateName}
            onSelectStarter={(prompt) => void handleSend(prompt)}
            onOpenTemplates={() => setPickerOpen(true)}
          />
        </div>
      </div>

      <div className="border-t border-border bg-[#09090b]/90 p-4">
        <div className="mx-auto max-w-4xl space-y-2.5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <ChatInput
            onSend={(text) => void handleSend(text)}
            onStop={stopStreaming}
            isStreaming={isStreaming}
            selectedModel={selectedModel}
          />
        </div>
      </div>
    </div>
  );
}
