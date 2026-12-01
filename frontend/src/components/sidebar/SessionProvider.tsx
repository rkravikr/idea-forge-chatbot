"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  ApiError,
  createSession as apiCreateSession,
  deleteSession as apiDeleteSession,
  listSessions as apiListSessions,
  updateSession as apiUpdateSession,
} from "@/lib/api";
import { sortSessionsWithPinned } from "@/lib/sessions";
import type {
  BrainstormSession,
  FrameworkType,
  SessionCreatePayload,
  SessionStatus,
  SessionUpdatePayload,
} from "@/types";

export interface SessionContextValue {
  sessions: BrainstormSession[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  refreshSessions: () => Promise<void>;
  createSession: (payload?: SessionCreatePayload) => Promise<BrainstormSession>;
  renameSession: (sessionId: string, title: string) => Promise<BrainstormSession>;
  setLocalSessionTitle: (sessionId: string, title: string) => void;
  updateSessionFramework: (
    sessionId: string,
    framework: FrameworkType,
    settingsPatch?: Record<string, unknown>
  ) => Promise<BrainstormSession>;
  togglePinSession: (
    sessionId: string,
    pinned: boolean
  ) => Promise<BrainstormSession>;
  toggleArchiveSession: (
    sessionId: string,
    nextStatus: SessionStatus
  ) => Promise<BrainstormSession>;
  deleteSession: (sessionId: string) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [sessions, setSessions] = useState<BrainstormSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const refreshSessions = useCallback(async () => {
    setError(null);
    try {
      const res = await apiListSessions();
      setSessions(sortSessionsWithPinned(res.sessions));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load sessions."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    apiListSessions()
      .then((res) => {
        if (!active) return;
        setSessions(sortSessionsWithPinned(res.sessions));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load sessions."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const createSession = useCallback(
    async (payload: SessionCreatePayload = {}): Promise<BrainstormSession> => {
      const created = await apiCreateSession(payload);
      setSessions((prev) => sortSessionsWithPinned([created, ...prev]));
      return created;
    },
    []
  );

  const renameSession = useCallback(
    async (sessionId: string, title: string): Promise<BrainstormSession> => {
      const updated = await apiUpdateSession(sessionId, { title });
      setSessions((prev) =>
        sortSessionsWithPinned(
          prev.map((item) => (item.id === sessionId ? updated : item))
        )
      );
      return updated;
    },
    []
  );

  const updateSessionFramework = useCallback(
    async (
      sessionId: string,
      framework: FrameworkType,
      settingsPatch?: Record<string, unknown>
    ): Promise<BrainstormSession> => {
      const payload: SessionUpdatePayload = { framework };
      if (settingsPatch) {
        payload.settings = settingsPatch;
      }
      const updated = await apiUpdateSession(sessionId, payload);
      setSessions((prev) =>
        sortSessionsWithPinned(
          prev.map((item) => (item.id === sessionId ? updated : item))
        )
      );
      return updated;
    },
    []
  );

  const togglePinSession = useCallback(
    async (
      sessionId: string,
      pinned: boolean
    ): Promise<BrainstormSession> => {
      const updated = await apiUpdateSession(sessionId, {
        settings: { pinned },
      });
      setSessions((prev) =>
        sortSessionsWithPinned(
          prev.map((item) => (item.id === sessionId ? updated : item))
        )
      );
      return updated;
    },
    []
  );

  const toggleArchiveSession = useCallback(
    async (
      sessionId: string,
      nextStatus: SessionStatus
    ): Promise<BrainstormSession> => {
      const updated = await apiUpdateSession(sessionId, { status: nextStatus });
      setSessions((prev) =>
        sortSessionsWithPinned(
          prev.map((item) => (item.id === sessionId ? updated : item))
        )
      );
      return updated;
    },
    []
  );

  const setLocalSessionTitle = useCallback((sessionId: string, title: string) => {
    setSessions((prev) =>
      prev.map((item) => (item.id === sessionId ? { ...item, title } : item))
    );
  }, []);

  const deleteSession = useCallback(async (sessionId: string): Promise<void> => {
    await apiDeleteSession(sessionId);
    setSessions((prev) => prev.filter((item) => item.id !== sessionId));
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      sessions,
      isLoading,
      error,
      searchQuery,
      setSearchQuery,
      refreshSessions,
      createSession,
      renameSession,
      setLocalSessionTitle,
      updateSessionFramework,
      togglePinSession,
      toggleArchiveSession,
      deleteSession,
    }),
    [
      sessions,
      isLoading,
      error,
      searchQuery,
      refreshSessions,
      createSession,
      renameSession,
      setLocalSessionTitle,
      updateSessionFramework,
      togglePinSession,
      toggleArchiveSession,
      deleteSession,
    ]
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSessionContext(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}
