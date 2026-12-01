"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getSessionMessages, streamChatMessage } from "@/lib/api";
import type { BrainstormMode, FrameworkType, Message, TemplateStep } from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface UseChatOptions {
  initialSessionId?: string | null;
  initialMode?: BrainstormMode | null;
  selectedModel: string;
  onSessionCreated?: (sessionId: string) => void;
  onSessionTitleChange?: (sessionId: string, title: string) => void;
  onAssistantMessageComplete?: (payload: {
    sessionId: string;
    messageId: string;
  }) => void;
}

export function useChat({
  initialSessionId = null,
  initialMode = null,
  selectedModel,
  onSessionCreated,
  onSessionTitleChange,
  onAssistantMessageComplete,
}: UseChatOptions) {
  const hasPersistedUuid = Boolean(
    initialSessionId && UUID_REGEX.test(initialSessionId)
  );
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const [sessionTitle, setSessionTitle] = useState<string | null>(
    initialSessionId && !hasPersistedUuid ? "Preview Session Shell" : null
  );
  const [framework, setFramework] = useState<FrameworkType>(() =>
    initialMode && initialMode !== "shower" ? initialMode : "freeform"
  );
  const [activeMode, setActiveMode] = useState<"shower" | null>(() =>
    initialMode === "shower" ? "shower" : null
  );
  const [scamperStep, setScamperStep] = useState<string>("S");
  const [thinkingHat, setThinkingHat] = useState<string>("white");
  const [templateName, setTemplateName] = useState<string | null>(null);
  const [templateSteps, setTemplateSteps] = useState<TemplateStep[] | null>(null);
  const [activeTemplateStep, setActiveTemplateStep] = useState<number>(1);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(hasPersistedUuid);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeStreamModel, setActiveStreamModel] = useState<string | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!initialSessionId || !UUID_REGEX.test(initialSessionId)) {
      return;
    }

    let active = true;

    getSessionMessages(initialSessionId)
      .then((res) => {
        if (!active) return;
        setSessionTitle(res.title);
        setFramework(res.framework);
        setTemplateName(res.template_name ?? null);
        setTemplateSteps(res.template_steps ?? null);

        const settingsObj = res.settings ?? {};
        setActiveMode(settingsObj.mode === "shower" ? "shower" : null);

        if (typeof settingsObj.scamper_step === "string") {
          setScamperStep(settingsObj.scamper_step);
        }
        if (typeof settingsObj.hat === "string") {
          setThinkingHat(settingsObj.hat);
        }

        const stepVal = settingsObj.template_step;
        if (typeof stepVal === "number") {
          setActiveTemplateStep(stepVal);
        } else if (res.template_steps && res.template_steps.length > 0) {
          setActiveTemplateStep(res.template_steps[0].step);
        }
        setMessages(res.messages);
      })
      .catch((err) => {
        if (!active) return;
        setMessages([]);
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load session history."
        );
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [initialSessionId]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  }, []);

  const applyLocalMode = useCallback((mode: BrainstormMode) => {
    if (mode === "shower") {
      setFramework("freeform");
      setActiveMode("shower");
    } else {
      setFramework(mode);
      setActiveMode(null);
    }
  }, []);

  const sendMessage = useCallback(
    async (
      rawText: string,
      options?: {
        templateStep?: number | null;
        frameworkStep?: string | number | null;
      }
    ) => {
      const content = rawText.trim();
      if (!content || isStreaming) return;

      const stepToSend =
        options?.templateStep !== undefined
          ? options.templateStep
          : templateSteps && templateSteps.length > 0
            ? activeTemplateStep
            : null;

      if (typeof stepToSend === "number") {
        setActiveTemplateStep(stepToSend);
      }

      let frameworkStepToSend: string | number | null =
        options?.frameworkStep ?? null;
      if (frameworkStepToSend === null) {
        if (framework === "scamper") {
          frameworkStepToSend = scamperStep;
        } else if (framework === "sixhats") {
          frameworkStepToSend = thinkingHat;
        }
      } else if (framework === "scamper") {
        setScamperStep(String(frameworkStepToSend));
      } else if (framework === "sixhats") {
        setThinkingHat(String(frameworkStepToSend));
      }

      setError(null);
      setIsStreaming(true);
      setFallbackUsed(false);
      setActiveStreamModel(selectedModel);

      const targetSessionId =
        sessionId && UUID_REGEX.test(sessionId) ? sessionId : null;

      const tempUserId = `temp-user-${Date.now()}`;
      const tempAssistantId = `temp-assistant-${Date.now()}`;
      const nowIso = new Date().toISOString();

      const optimisticUser: Message = {
        id: tempUserId,
        session_id: targetSessionId ?? "pending",
        role: "user",
        content,
        metadata: { requested_model: selectedModel },
        order_index: messages.length + 1,
        created_at: nowIso,
      };

      const optimisticAssistant: Message = {
        id: tempAssistantId,
        session_id: targetSessionId ?? "pending",
        role: "assistant",
        content: "",
        metadata: { model: selectedModel },
        order_index: messages.length + 2,
        created_at: nowIso,
      };

      setMessages((prev) => [...prev, optimisticUser, optimisticAssistant]);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      let createdNewSessionId: string | null = null;
      let completedPayload: { sessionId: string; messageId: string } | null = null;

      try {
        await streamChatMessage({
          sessionId: targetSessionId,
          templateStep: stepToSend,
          framework,
          frameworkStep: frameworkStepToSend,
          mode: activeMode,
          message: content,
          model: selectedModel,
          signal: controller.signal,
          onMeta: (meta) => {
            setSessionId(meta.session_id);
            if (!targetSessionId) {
              createdNewSessionId = meta.session_id;
            }
            if (meta.session_title) {
              setSessionTitle(meta.session_title);
              onSessionTitleChange?.(meta.session_id, meta.session_title);
            }
            setActiveStreamModel(meta.model);
            setFallbackUsed(meta.fallback_used);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempUserId || m.id === tempAssistantId
                  ? {
                      ...m,
                      session_id: meta.session_id,
                      metadata:
                        m.id === tempAssistantId
                          ? { model: meta.model, fallback_used: meta.fallback_used }
                          : m.metadata,
                    }
                  : m
              )
            );
          },
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: `${m.content}${token}` }
                  : m
              )
            );
          },
          onDone: (done) => {
            completedPayload = {
              sessionId: done.session_id,
              messageId: done.assistant_message_id,
            };
            if (done.session_title) {
              setSessionTitle(done.session_title);
              onSessionTitleChange?.(done.session_id, done.session_title);
            }
            setActiveStreamModel(done.model);
            setFallbackUsed(done.fallback_used);
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === tempUserId) {
                  return {
                    ...m,
                    id: done.user_message_id,
                    session_id: done.session_id,
                  };
                }
                if (m.id === tempAssistantId) {
                  return {
                    ...m,
                    id: done.assistant_message_id,
                    session_id: done.session_id,
                    metadata: {
                      model: done.model,
                      fallback_used: done.fallback_used,
                    },
                  };
                }
                return m;
              })
            );
          },
        });

        if (completedPayload) {
          onAssistantMessageComplete?.(completedPayload);
        }

        if (createdNewSessionId) {
          onSessionCreated?.(createdNewSessionId);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const errMessage =
          err instanceof ApiError
            ? err.message
            : "Streaming failed. Please verify backend & OpenRouter configuration.";
        setError(errMessage);
        setMessages((prev) =>
          prev.filter((m) => !(m.id === tempAssistantId && !m.content))
        );
      } finally {
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [
      activeMode,
      activeTemplateStep,
      framework,
      isStreaming,
      messages.length,
      onAssistantMessageComplete,
      onSessionCreated,
      onSessionTitleChange,
      scamperStep,
      selectedModel,
      sessionId,
      templateSteps,
      thinkingHat,
    ]
  );

  return {
    sessionId,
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
    activeStreamModel,
    fallbackUsed,
    error,
    sendMessage,
    stopStreaming,
  };
}
