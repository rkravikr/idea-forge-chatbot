"use client";

import { useMemo } from "react";
import { Loader2, Pin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SessionItem } from "@/components/sidebar/SessionItem";
import { useSession } from "@/hooks/useSession";
import { isSessionPinned } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import type { SessionStatus } from "@/types";

interface SessionListProps {
  onNavigate?: () => void;
}

export function SessionList({ onNavigate }: SessionListProps) {
  const {
    sessions,
    isLoading,
    error,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
  } = useSession();

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sessions.filter((session) => {
      if (session.status !== statusFilter) return false;
      if (!query) return true;
      return session.title.toLowerCase().includes(query);
    });
  }, [sessions, statusFilter, searchQuery]);

  const pinnedSessions = useMemo(
    () => filteredSessions.filter(isSessionPinned),
    [filteredSessions]
  );

  const regularSessions = useMemo(
    () => filteredSessions.filter((session) => !isSessionPinned(session)),
    [filteredSessions]
  );

  const activeCount = useMemo(
    () => sessions.filter((s) => s.status === "active").length,
    [sessions]
  );
  const archivedCount = useMemo(
    () => sessions.filter((s) => s.status === "archived").length,
    [sessions]
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Chats
        </span>
        <div className="flex items-center gap-0.5 rounded-full border border-border bg-card p-0.5">
          {(
            [
              { id: "active", label: "Active", count: activeCount },
              { id: "archived", label: "Archived", count: archivedCount },
            ] as Array<{ id: SessionStatus; label: string; count: number }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors",
                statusFilter === tab.id
                  ? "bg-secondary font-semibold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search chats..."
          aria-label="Search chats"
          className="h-9 rounded-xl border-border bg-card pl-9 pr-8 text-[13px] placeholder:text-muted-foreground/75"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-2.5 rounded-md text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2.5 px-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-[var(--editorial-accent)]" />
          <span>Loading chats...</span>
        </div>
      ) : error ? (
        <p className="px-2 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : filteredSessions.length === 0 ? (
        <p className="px-2 py-3 text-xs leading-relaxed text-muted-foreground">
          {searchQuery.trim()
            ? "No matching chats."
            : statusFilter === "archived"
              ? "No archived chats."
              : "No active chats yet. Start brainstorming to create one."}
        </p>
      ) : (
        <div className="space-y-3">
          {pinnedSessions.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 px-2 pt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--editorial-accent)]">
                <Pin className="size-3" />
                <span>Pinned</span>
              </div>
              <div className="space-y-1">
                {pinnedSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>
          )}

          {regularSessions.length > 0 && (
            <div className="space-y-1">
              {pinnedSessions.length > 0 && (
                <div className="px-2 pt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/85">
                  Recent
                </div>
              )}
              <div className="space-y-1">
                {regularSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
