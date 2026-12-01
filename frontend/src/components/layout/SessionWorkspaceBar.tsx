"use client";

import { useState } from "react";
import { Link, usePathname } from "@/lib/router";
import {
  Check,
  Download,
  Lightbulb,
  MessageSquare,
  Network,
  Pencil,
  X,
} from "lucide-react";
import { ExportDialog } from "@/components/export/ExportDialog";
import { SidebarToggleButton } from "@/components/layout/WorkspaceTopEdge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border/75 bg-background/95 px-3 py-2 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
        <SidebarToggleButton />

        {isEditing ? (
          <div className="flex min-w-0 flex-1 items-center gap-1">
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
              className="h-8 w-full max-w-[220px] rounded-lg border-border bg-card px-2.5 text-sm sm:w-56"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={isSaving}
              onClick={() => void saveTitle()}
              aria-label="Save title"
              className="h-8 w-8 shrink-0 rounded-lg text-emerald-500 hover:bg-secondary"
            >
              <Check className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
              aria-label="Cancel edit"
              className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:bg-secondary"
            >
              <X className="size-4" />
            </Button>
          </div>
        ) : liveSession ? (
          <button
            type="button"
            onClick={() => {
              setDraftTitle(displayTitle);
              setIsEditing(true);
            }}
            aria-label="Rename session"
            title="Click to rename chat"
            className="group inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-secondary/60"
          >
            <h1 className="truncate font-display text-[15px] font-semibold tracking-tight text-foreground sm:text-lg">
              {displayTitle}
            </h1>
            <Pencil className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
          </button>
        ) : (
          <h1 className="truncate font-display text-[15px] font-semibold tracking-tight text-foreground sm:text-lg">
            {displayTitle}
          </h1>
        )}

        {frameworkControl ??
          (frameworkLabel && frameworkLabel !== "Freeform" ? (
            <span className="hidden rounded-full border border-border bg-secondary/75 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
              {frameworkLabel}
            </span>
          ) : null)}
      </div>

      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
        {extraActions}
        <nav className="flex items-center gap-0.5 rounded-full border border-border bg-secondary/60 p-0.5 sm:gap-1">
          {views.map((view) => {
            const Icon = view.icon;
            const ideaCount =
              view.label === "Ideas" ? (liveSession?.idea_count ?? 0) : 0;
            return (
              <Link
                key={view.href}
                href={view.href}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3 sm:text-xs",
                  view.active
                    ? "bg-card font-semibold text-foreground shadow-2xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{view.label}</span>
                {ideaCount > 0 && (
                  <span className="rounded-full bg-secondary px-1.5 font-mono text-[10px] text-muted-foreground">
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
          title={
            canExport
              ? "Export session (Markdown, PDF, JSON)"
              : "Start chatting to enable export"
          }
          className="h-7 shrink-0 rounded-full border-border bg-transparent px-2.5 text-[11px] text-foreground hover:bg-secondary disabled:text-muted-foreground sm:h-8 sm:px-3 sm:text-xs"
        >
          <Download className="mr-1 size-3.5 sm:mr-1.5" />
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
