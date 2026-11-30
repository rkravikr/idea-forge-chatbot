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
import { cn } from "@/lib/utils";
import type { BrainstormSession } from "@/types";

interface SessionItemProps {
  session: BrainstormSession;
  onNavigate?: () => void;
}

export function SessionItem({ session, onNavigate }: SessionItemProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { renameSession, toggleArchiveSession, deleteSession } = useSession();

  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(session.title);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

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
      <div className="flex items-center gap-1 rounded-[4px] border border-[#8b5cf6]/50 bg-[#1c1c1f] p-1">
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
          className="h-6 border-0 bg-transparent px-1.5 text-xs shadow-none focus-visible:ring-0"
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={isBusy}
          onClick={() => void submitRename()}
          aria-label="Save session title"
          className="h-6 w-6 shrink-0 rounded-[2px] text-emerald-400 hover:bg-[#27272a]"
        >
          <Check className="size-3" />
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
          className="h-6 w-6 shrink-0 rounded-[2px] text-zinc-400 hover:bg-[#27272a]"
        >
          <X className="size-3" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-[4px] border px-2 py-1.5 text-xs transition-colors",
          isActive
            ? "border-[#8b5cf6]/45 bg-[#8b5cf6]/12 text-foreground shadow-[0_0_12px_rgba(139,92,246,0.12)]"
            : "border-transparent text-muted-foreground hover:border-border hover:bg-[#1c1c1f] hover:text-foreground"
        )}
      >
        <Link
          href={`/chat/${session.id}`}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <MessageSquare
            className={cn(
              "size-3 shrink-0",
              isActive ? "text-[#a78bfa]" : "text-zinc-500"
            )}
          />
          <span className="truncate">{session.title}</span>
        </Link>

        {typeof session.message_count === "number" && session.message_count > 0 && (
          <span className="shrink-0 font-mono text-[10px] text-zinc-500 group-hover:hidden">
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
              aria-label={`Manage session ${session.title}`}
              className="h-5 w-5 shrink-0 rounded-[2px] opacity-70 transition-opacity hover:bg-[#27272a] group-hover:opacity-100"
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-40 rounded-[4px] border-border bg-[#18181b]"
          >
            <DropdownMenuItem
              onSelect={() => {
                setDraftTitle(session.title);
                setIsRenaming(true);
              }}
              className="cursor-pointer text-xs"
            >
              <Pencil className="mr-2 size-3" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => void handleToggleArchive()}
              className="cursor-pointer text-xs"
            >
              {session.status === "archived" ? (
                <>
                  <ArchiveRestore className="mr-2 size-3" />
                  Unarchive
                </>
              ) : (
                <>
                  <Archive className="mr-2 size-3" />
                  Archive
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setConfirmDeleteOpen(true)}
              className="cursor-pointer text-xs text-red-300 focus:text-red-200"
            >
              <Trash2 className="mr-2 size-3" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="rounded-[4px] border-border bg-[#18181b] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">
              Delete brainstorm session?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              This will permanently remove{" "}
              <span className="font-medium text-foreground">{session.title}</span>{" "}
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
              className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isBusy}
              onClick={() => void handleConfirmDelete()}
              className="h-8 rounded-[4px] bg-red-600 text-xs text-white hover:bg-red-700"
            >
              {isBusy ? "Deleting..." : "Delete Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
