"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Check,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/useSession";
import { isSessionPinned } from "@/lib/sessions";
import { cn } from "@/lib/utils";
import type { BrainstormSession } from "@/types";

interface SessionItemProps {
  session: BrainstormSession;
  onNavigate?: () => void;
}

export function SessionItem({ session, onNavigate }: SessionItemProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    renameSession,
    togglePinSession,
    toggleArchiveSession,
    deleteSession,
  } = useSession();

  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(session.title);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isPinned = isSessionPinned(session);
  const isActive =
    pathname === `/chat/${session.id}` ||
    pathname === `/ideas/${session.id}` ||
    pathname === `/mindmap/${session.id}`;

  async function submitRename() {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === session.title) {
      setDraftTitle(session.title);
      setIsRenaming(false);
      return;
    }

    setIsBusy(true);
    try {
      await renameSession(session.id, trimmed);
      setIsRenaming(false);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleTogglePin() {
    setIsBusy(true);
    try {
      await togglePinSession(session.id, !isPinned);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleArchive() {
    setIsBusy(true);
    try {
      const nextStatus = session.status === "archived" ? "active" : "archived";
      await toggleArchiveSession(session.id, nextStatus);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setIsBusy(true);
    try {
      await deleteSession(session.id);
      setConfirmDeleteOpen(false);
      if (isActive) {
        router.replace("/chat");
      }
      onNavigate?.();
    } finally {
      setIsBusy(false);
    }
  }

  if (isRenaming) {
    return (
      <div className="flex items-center gap-1.5 rounded-xl border border-[var(--editorial-accent-border)] bg-card p-1.5 shadow-xs">
        <Input
          autoFocus
          value={draftTitle}
          disabled={isBusy}
          onChange={(e) => setDraftTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submitRename();
            } else if (e.key === "Escape") {
              setDraftTitle(session.title);
              setIsRenaming(false);
            }
          }}
          aria-label="Rename session title"
          className="h-8 border-0 bg-transparent px-2 text-sm font-medium shadow-none focus-visible:ring-0"
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={isBusy}
          onClick={() => void submitRename()}
          aria-label="Save session title"
          className="h-7 w-7 shrink-0 rounded-lg text-emerald-600 hover:bg-secondary dark:text-emerald-400"
        >
          <Check className="size-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={isBusy}
          onClick={() => {
            setDraftTitle(session.title);
            setIsRenaming(false);
          }}
          aria-label="Cancel rename"
          className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:bg-secondary"
        >
          <X className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm transition-all",
          isActive
            ? "bg-card font-medium text-foreground shadow-xs ring-1 ring-border"
            : "font-normal text-muted-foreground hover:bg-sidebar-accent/85 hover:text-foreground"
        )}
      >
        <Link
          href={`/chat/${session.id}`}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 py-0.5"
        >
          {isPinned ? (
            <Pin
              className="size-4 shrink-0 text-[var(--editorial-accent)]"
              strokeWidth={2}
            />
          ) : (
            <MessageSquare
              className={cn(
                "size-4 shrink-0",
                isActive
                  ? "text-[var(--editorial-accent)]"
                  : "text-muted-foreground/75 group-hover:text-foreground"
              )}
              strokeWidth={1.85}
            />
          )}
          <span className="truncate leading-snug">{session.title}</span>
        </Link>

        {typeof session.message_count === "number" &&
          session.message_count > 0 && (
            <span className="shrink-0 rounded-full bg-secondary/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
              {session.message_count}
            </span>
          )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isBusy}
              aria-label={`Manage chat ${session.title}`}
              title="Pin, rename, archive, or delete chat"
              className={cn(
                "h-7 w-7 shrink-0 rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                "opacity-65 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:bg-secondary data-[state=open]:text-foreground data-[state=open]:opacity-100"
              )}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            <DropdownMenuItem
              onSelect={() => void handleTogglePin()}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-[13px] font-medium"
            >
              {isPinned ? (
                <>
                  <PinOff className="mr-2.5 size-4 text-muted-foreground" />
                  Unpin chat
                </>
              ) : (
                <>
                  <Pin className="mr-2.5 size-4 text-[var(--editorial-accent)]" />
                  Pin chat
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              onSelect={() => {
                setDraftTitle(session.title);
                setIsRenaming(true);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-[13px] font-medium"
            >
              <Pencil className="mr-2.5 size-4 text-muted-foreground" />
              Rename
            </DropdownMenuItem>

            <DropdownMenuItem
              onSelect={() => void handleToggleArchive()}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-[13px] font-medium"
            >
              {session.status === "archived" ? (
                <>
                  <ArchiveRestore className="mr-2.5 size-4 text-muted-foreground" />
                  Unarchive
                </>
              ) : (
                <>
                  <Archive className="mr-2.5 size-4 text-muted-foreground" />
                  Archive
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem
              onSelect={() => setConfirmDeleteOpen(true)}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-[13px] font-medium text-red-600 focus:bg-red-500/10 focus:text-red-700 dark:text-red-400 dark:focus:text-red-300"
            >
              <Trash2 className="mr-2.5 size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="rounded-2xl border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold">
              Delete brainstorm chat?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              This will permanently remove{" "}
              <span className="font-semibold text-foreground">
                {session.title}
              </span>{" "}
              along with all its messages and extracted ideas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => setConfirmDeleteOpen(false)}
              className="h-9 rounded-full border-border bg-background px-4 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isBusy}
              onClick={() => void handleConfirmDelete()}
              className="h-9 rounded-full bg-red-600 px-4 text-xs font-medium text-white hover:bg-red-700"
            >
              {isBusy ? "Deleting..." : "Delete Chat"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
