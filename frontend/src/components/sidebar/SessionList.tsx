"use client";

import { useMemo } from "react";
import { Loader2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SessionItem } from "@/components/sidebar/SessionItem";
import { useSession } from "@/hooks/useSession";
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

  const activeCount = useMemo(
    () => sessions.filter((s) => s.status === "active").length,
    [sessions]
  );
  const archivedCount = useMemo(
    () => sessions.filter((s) => s.status === "archived").length,
    [sessions]
  );

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1.5">
        <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Sessions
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
                "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] transition-colors",
                statusFilter === tab.id
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <Badge
                variant="outline"
                className="h-3.5 border-0 bg-transparent px-0 font-mono text-[9px] text-muted-foreground"
              >
                {tab.count}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      <div className="relative px-0.5">
        <Search className="pointer-events-none absolute left-3 top-2 size-3 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search sessions..."
          aria-label="Search sessions"
          className="h-7 rounded-lg border-border bg-card pl-7 text-[11px] placeholder:text-muted-foreground/75 glow-violet"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 px-2 py-3 text-[11px] text-muted-foreground">
          <Loader2 className="size-3 animate-spin text-[var(--editorial-accent)]" />
          <span>Loading sessions...</span>
        </div>
      ) : error ? (
        <p className="px-2 py-2 text-[11px] text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : filteredSessions.length === 0 ? (
        <p className="px-2 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {searchQuery.trim()
            ? "No matching sessions."
            : statusFilter === "archived"
              ? "No archived sessions."
              : "No active sessions yet. Start writing to create one."}
        </p>
      ) : (
        <div className="space-y-0.5">
          {filteredSessions.map((session) => (
            <SessionItem
              key={session.id}
              session={session}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
