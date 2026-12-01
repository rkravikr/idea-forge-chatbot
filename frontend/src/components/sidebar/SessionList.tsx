"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SessionItem } from "@/components/sidebar/SessionItem";
import { useSession } from "@/hooks/useSession";
import { isSessionPinned } from "@/lib/sessions";

interface SessionListProps {
  onNavigate?: () => void;
  searchOpen?: boolean;
  onCloseSearch?: () => void;
}

export function SessionList({
  onNavigate,
  searchOpen = false,
  onCloseSearch,
}: SessionListProps) {
  const {
    sessions,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
  } = useSession();
  const [pinnedOpen, setPinnedOpen] = useState(true);

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sessions.filter((session) => {
      if (session.status !== "active") return false;
      if (!query) return true;
      return session.title.toLowerCase().includes(query);
    });
  }, [sessions, searchQuery]);

  const pinnedSessions = useMemo(
    () => filteredSessions.filter(isSessionPinned),
    [filteredSessions]
  );

  const regularSessions = useMemo(
    () => filteredSessions.filter((session) => !isSessionPinned(session)),
    [filteredSessions]
  );

  return (
    <div className="space-y-3">
      {(searchOpen || searchQuery.trim().length > 0) && (
        <div className="relative px-0.5">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchQuery("");
                onCloseSearch?.();
              }
            }}
            placeholder="Filter conversations..."
            aria-label="Search conversations"
            className="h-8.5 rounded-lg border-border bg-card pl-8.5 pr-8 text-[13px] placeholder:text-muted-foreground/75"
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              onCloseSearch?.();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-2 rounded-md p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 px-2.5 py-3 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
          <span>Loading conversations...</span>
        </div>
      ) : error ? (
        <p className="px-2.5 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : filteredSessions.length === 0 ? (
        <p className="px-2.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {searchQuery.trim()
            ? "No matching conversations."
            : "No conversations yet."}
        </p>
      ) : (
        <div className="space-y-4">
          {pinnedSessions.length > 0 && (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setPinnedOpen((prev) => !prev)}
                className="flex w-full items-center gap-1 rounded-md px-2.5 py-1 text-left text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>Pinned</span>
                {pinnedOpen ? (
                  <ChevronDown className="size-3.5 opacity-75" />
                ) : (
                  <ChevronRight className="size-3.5 opacity-75" />
                )}
              </button>

              {pinnedOpen && (
                <div className="space-y-0.5">
                  {pinnedSessions.map((session) => (
                    <SessionItem
                      key={session.id}
                      session={session}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {regularSessions.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[12.5px] font-medium text-muted-foreground">
                Recents
              </div>
              <div className="space-y-0.5">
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
