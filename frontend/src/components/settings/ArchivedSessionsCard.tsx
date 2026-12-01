"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArchiveRestore, MessageSquare, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/hooks/useSession";
import type { BrainstormSession } from "@/types";

/**
 * Structured Archived Chats section allowing users to restore or permanently
 * delete archived conversations.
 */
export function ArchivedSessionsCard() {
  const { sessions, isLoading, toggleArchiveSession, deleteSession } =
    useSession();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<BrainstormSession | null>(
    null
  );

  const archivedSessions = useMemo(
    () => sessions.filter((session) => session.status === "archived"),
    [sessions]
  );

  async function handleRestore(session: BrainstormSession) {
    setBusyId(session.id);
    try {
      await toggleArchiveSession(session.id, "active");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmTarget) return;
    setBusyId(confirmTarget.id);
    try {
      await deleteSession(confirmTarget.id);
      setConfirmTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Stored Conversations
            </h2>
            <p className="text-xs text-muted-foreground">
              Restore conversations back into your active sidebar or delete them permanently.
            </p>
          </div>
          <Badge
            variant="outline"
            className="rounded-full border-border bg-secondary/75 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground"
          >
            {archivedSessions.length}
          </Badge>
        </div>

        {isLoading ? (
          <p className="py-2 text-xs text-muted-foreground">
            Loading archived conversations...
          </p>
        ) : archivedSessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 bg-card/40 px-4 py-7 text-center text-xs text-muted-foreground">
            No archived conversations. Use the <span className="font-mono text-foreground">···</span> menu on any sidebar conversation and select{" "}
            <span className="font-medium text-foreground">Archive</span>.
          </div>
        ) : (
          <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55">
            {archivedSessions.map((session) => {
              const isBusy = busyId === session.id;
              const msgCount = session.message_count ?? 0;
              return (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-secondary/35"
                >
                  <Link
                    href={`/chat/${encodeURIComponent(session.id)}`}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:underline"
                  >
                    <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-foreground">
                        {session.title}
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {msgCount} message{msgCount === 1 ? "" : "s"}
                      </div>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleRestore(session)}
                      className="h-7 gap-1.5 rounded-md border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-secondary"
                    >
                      <ArchiveRestore className="size-3" />
                      <span>Restore</span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => setConfirmTarget(session)}
                      aria-label={`Delete archived conversation ${session.title}`}
                      title="Delete permanently"
                      className="h-7 w-7 rounded-md text-muted-foreground hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
      >
        <DialogContent className="rounded-2xl border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold">
              Delete archived conversation?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This will permanently remove{" "}
              <span className="font-semibold text-foreground">
                {confirmTarget?.title}
              </span>{" "}
              along with all its messages and extracted ideas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyId !== null}
              onClick={() => setConfirmTarget(null)}
              className="h-9 rounded-full border-border bg-background px-4 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busyId !== null}
              onClick={() => void handleConfirmDelete()}
              className="h-9 rounded-full bg-red-600 px-4 text-xs font-medium text-white hover:bg-red-700"
            >
              {busyId !== null ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
