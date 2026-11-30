"use client";

import { useCallback, useEffect, useState } from "react";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import {
  ApiError,
  createIdea,
  deleteIdea,
  extractSessionIdeas,
  getSession,
  listSessionIdeas,
  refineIdeas,
  updateIdea,
} from "@/lib/api";
import type {
  BrainstormSession,
  ChatRefinePayload,
  ChatRefineResponse,
  Idea,
  IdeaCreatePayload,
  IdeaExtractResponse,
  IdeaUpdatePayload,
} from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useIdeas(sessionId: string) {
  const isValidSession = UUID_REGEX.test(sessionId);
  const { selectedModel } = useModels();
  const { refreshSessions } = useSession();

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [sessionMeta, setSessionMeta] = useState<BrainstormSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidSession);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isValidSession) return;
    setError(null);
    const [ideasRes, sessRes] = await Promise.all([
      listSessionIdeas(sessionId),
      getSession(sessionId).catch(() => null),
    ]);
    setIdeas(ideasRes.ideas);
    if (sessRes) {
      setSessionMeta(sessRes);
    }
  }, [isValidSession, sessionId]);

  useEffect(() => {
    if (!isValidSession) return;
    let active = true;

    Promise.all([
      listSessionIdeas(sessionId),
      getSession(sessionId).catch(() => null),
    ])
      .then(([ideasRes, sessRes]) => {
        if (!active) return;
        setIdeas(ideasRes.ideas);
        if (sessRes) setSessionMeta(sessRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load session ideas."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isValidSession, sessionId]);

  const addIdea = useCallback(
    async (payload: IdeaCreatePayload): Promise<Idea> => {
      const created = await createIdea(sessionId, payload);
      setIdeas((prev) => [created, ...prev]);
      void refreshSessions();
      return created;
    },
    [refreshSessions, sessionId]
  );

  const patchIdea = useCallback(
    async (ideaId: string, payload: IdeaUpdatePayload): Promise<Idea> => {
      const updated = await updateIdea(ideaId, payload);
      setIdeas((prev) =>
        prev.map((item) => (item.id === ideaId ? updated : item))
      );
      return updated;
    },
    []
  );

  const removeIdea = useCallback(
    async (ideaId: string): Promise<void> => {
      await deleteIdea(ideaId);
      setIdeas((prev) => prev.filter((item) => item.id !== ideaId));
      void refreshSessions();
    },
    [refreshSessions]
  );

  const runExtraction = useCallback(
    async (options?: {
      messageId?: string;
      text?: string;
    }): Promise<IdeaExtractResponse | null> => {
      if (!isValidSession || isExtracting) return null;
      setError(null);
      setExtractNotice(null);
      setIsExtracting(true);
      try {
        const res = await extractSessionIdeas(sessionId, {
          message_id: options?.messageId ?? null,
          text: options?.text ?? null,
          model: selectedModel,
        });
        if (res.extracted.length > 0) {
          setIdeas((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const additions = res.extracted.filter(
              (item) => !existingIds.has(item.id)
            );
            return [...additions, ...prev];
          });
          void refreshSessions();
        }
        const summary =
          res.created_count > 0
            ? `Added ${res.created_count} new idea card${res.created_count === 1 ? "" : "s"} (${res.method}).`
            : res.skipped_duplicates > 0
              ? `All ${res.skipped_duplicates} detected ideas are already on the board.`
              : "No new discrete ideas were detected.";
        setExtractNotice(summary);
        return res;
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Idea extraction failed. Verify your chat has brainstorm output."
        );
        return null;
      } finally {
        setIsExtracting(false);
      }
    },
    [isExtracting, isValidSession, refreshSessions, selectedModel, sessionId]
  );

  const refineSelectedIdeas = useCallback(
    async (
      payload: Omit<ChatRefinePayload, "model">
    ): Promise<ChatRefineResponse> => {
      setIsRefining(true);
      try {
        const res = await refineIdeas({
          ...payload,
          model: selectedModel,
        });
        const refinedCard = res.refined_idea;
        if (refinedCard) {
          setIdeas((prev) => {
            if (prev.some((item) => item.id === refinedCard.id)) {
              return prev;
            }
            return [refinedCard, ...prev];
          });
          void refreshSessions();
        }
        return res;
      } finally {
        setIsRefining(false);
      }
    },
    [refreshSessions, selectedModel]
  );

  return {
    isValidSession,
    ideas,
    sessionMeta,
    isLoading,
    isExtracting,
    isRefining,
    error,
    extractNotice,
    clearNotice: () => setExtractNotice(null),
    reload,
    addIdea,
    patchIdea,
    removeIdea,
    runExtraction,
    refineSelectedIdeas,
  };
}
