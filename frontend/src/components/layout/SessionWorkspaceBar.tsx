"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  Download,
  Lightbulb,
  MessageSquare,
  Network,
  Pencil,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExportDialog } from "@/components/export/ExportDialog";
import { useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SessionWorkspaceBarProps {
  sessionId: string;
  title?: string;
  frameworkLabel?: string;
  frameworkControl?: React.ReactNode;
  extraActions?: React.ReactNode;
}

export function SessionWorkspaceBar({
  sessionId,
  title = "Brainstorm Session",
  frameworkLabel = "Freeform",
  frameworkControl,
  extraActions,
}: SessionWorkspaceBarProps) {
  const pathname = usePathname();
  const { sessions, renameSession } = useSession();

  const liveSession = sessions.find((s) => s.id === sessionId);
  const displayTitle = liveSession?.title ?? title;

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(displayTitle);
  const [isSaving, setIsSaving] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const canExport = UUID_REGEX.test(sessionId);

  const safeId = encodeURIComponent(sessionId);

  const views = [
    {
      href: `/chat/${safeId}`,
      label: "Chat",
      icon: MessageSquare,
      active: pathname.startsWith("/chat/"),
    },
    {
      href: `/ideas/${safeId}`,
      label: "Ideas",
      icon: Lightbulb,
      active: pathname.startsWith("/ideas/"),
    },
    {
      href: `/mindmap/${safeId}`,
      label: "Mind Map",
      icon: Network,
      active: pathname.startsWith("/mindmap/"),
    },
  ] as const;

  async function saveTitle() {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === displayTitle || !liveSession) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      await renameSession(sessionId, trimmed);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#111114]/90 px-4 py-2.5 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {isEditing ? (
          <div className="flex items-center gap-1">
            <Input
              autoFocus
              value={draftTitle}
              disabled={isSaving}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void saveTitle();
                } else if (e.key === "Escape") {
                  setIsEditing(false);
                }
              }}
              aria-label="Edit current session title"
              className="h-7 w-56 rounded-[4px] border-[#8b5cf6]/50 bg-[#09090b] px-2 text-xs"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={isSaving}
              onClick={() => void saveTitle()}
              aria-label="Save title"
              className="h-7 w-7 rounded-[4px] text-emerald-400 hover:bg-[#1c1c1f]"
            >
              <Check className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
              aria-label="Cancel edit"
              className="h-7 w-7 rounded-[4px] text-zinc-400 hover:bg-[#1c1c1f]"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-1.5">
            <h1 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {displayTitle}
            </h1>
            {liveSession && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => {
                  setDraftTitle(displayTitle);
                  setIsEditing(true);
                }}
                aria-label="Rename session"
                className="h-6 w-6 shrink-0 rounded-[4px] text-zinc-500 hover:bg-[#1c1c1f] hover:text-foreground"
              >
                <Pencil className="size-3" />
              </Button>
            )}
          </div>
        )}

        {frameworkControl ?? (
          <Badge
            variant="outline"
            className="h-5 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] font-medium text-[#a78bfa]"
          >
            {frameworkLabel}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {extraActions}
        <nav className="flex items-center gap-1 rounded-[4px] border border-border bg-[#18181b] p-0.5">
          {views.map((view) => {
            const Icon = view.icon;
            const ideaCount =
              view.label === "Ideas" ? (liveSession?.idea_count ?? 0) : 0;
            return (
              <Link
                key={view.href}
                href={view.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs transition-colors",
                  view.active
                    ? "bg-[#8b5cf6]/20 font-medium text-[#fafafa] border border-[#8b5cf6]/40"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                <span>{view.label}</span>
                {ideaCount > 0 && (
                  <span className="rounded-[2px] bg-[#8b5cf6]/25 px-1 font-mono text-[10px] text-[#c4b5fd]">
                    {ideaCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canExport}
          onClick={() => setExportOpen(true)}
          title={canExport ? "Export session (Markdown, PDF, JSON)" : "Start chatting to enable export"}
          className="h-7 rounded-[4px] border-border bg-[#18181b] text-xs text-zinc-200 hover:border-[#8b5cf6]/50 hover:text-white disabled:text-muted-foreground"
        >
          <Download className="mr-1.5 size-3" />
          Export
        </Button>
      </div>

      {canExport && (
        <ExportDialog
          open={exportOpen}
          onOpenChange={setExportOpen}
          sessionId={sessionId}
          sessionTitle={displayTitle}
        />
      )}
    </div>
  );
}
