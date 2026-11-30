"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  GitBranch,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Idea, IdeaStatus, IdeaUpdatePayload } from "@/types";

const STATUS_META: Record<
  IdeaStatus,
  { label: string; badgeClass: string }
> = {
  raw: {
    label: "Raw",
    badgeClass: "border-border bg-secondary text-muted-foreground",
  },
  refined: {
    label: "Refined",
    badgeClass:
      "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]",
  },
  actionable: {
    label: "Actionable",
    badgeClass:
      "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  },
  archived: {
    label: "Archived",
    badgeClass: "border-border bg-muted text-muted-foreground/75",
  },
};

interface IdeaCardProps {
  idea: Idea;
  parentTitle?: string | null;
  childCount?: number;
  isSelected?: boolean;
  onToggleSelect?: (ideaId: string) => void;
  onRefineAction?: (
    action: "expand" | "challenge" | "reframe",
    idea: Idea
  ) => void;
  onUpdate: (ideaId: string, payload: IdeaUpdatePayload) => Promise<Idea>;
  onDelete: (ideaId: string) => Promise<void>;
}

export function IdeaCard({
  idea,
  parentTitle = null,
  childCount = 0,
  isSelected = false,
  onToggleSelect,
  onRefineAction,
  onUpdate,
  onDelete,
}: IdeaCardProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(idea.title);
  const [draftDescription, setDraftDescription] = useState(
    idea.description ?? ""
  );
  const [draftCategory, setDraftCategory] = useState(idea.category ?? "");
  const [draftTags, setDraftTags] = useState(idea.tags.join(", "));
  const [draftStatus, setDraftStatus] = useState<IdeaStatus>(idea.status);
  const [draftPriority, setDraftPriority] = useState<number | null>(
    idea.priority
  );
  const [editError, setEditError] = useState<string | null>(null);

  const statusMeta = STATUS_META[idea.status] ?? STATUS_META.raw;

  async function handlePriorityClick(value: number) {
    if (busyAction) return;
    setBusyAction("priority");
    try {
      const nextPriority = idea.priority === value ? null : value;
      await onUpdate(idea.id, { priority: nextPriority });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleStatusChange(nextStatus: IdeaStatus) {
    if (nextStatus === idea.status || busyAction) return;
    setBusyAction("status");
    try {
      await onUpdate(idea.id, { status: nextStatus });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDelete() {
    if (busyAction) return;
    setBusyAction("delete");
    try {
      await onDelete(idea.id);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCopy() {
    const lines = [
      idea.title,
      idea.description ? `\n${idea.description}` : "",
      idea.category ? `\nCategory: ${idea.category}` : "",
      idea.tags.length > 0 ? `\nTags: ${idea.tags.join(", ")}` : "",
    ]
      .join("")
      .trim();

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  function openEditDialog() {
    setDraftTitle(idea.title);
    setDraftDescription(idea.description ?? "");
    setDraftCategory(idea.category ?? "");
    setDraftTags(idea.tags.join(", "));
    setDraftStatus(idea.status);
    setDraftPriority(idea.priority);
    setEditError(null);
    setEditOpen(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedTitle = draftTitle.trim();
    if (!cleanedTitle) {
      setEditError("Idea title is required.");
      return;
    }

    setBusyAction("edit");
    setEditError(null);
    try {
      const parsedTags = draftTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await onUpdate(idea.id, {
        title: cleanedTitle,
        description: draftDescription.trim() || null,
        category: draftCategory.trim() || null,
        tags: parsedTags,
        status: draftStatus,
        priority: draftPriority,
      });
      setEditOpen(false);
    } catch {
      setEditError("Could not save changes to this idea card.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <>
      <Card
        className={cn(
          "rounded-2xl border-border studio-surface glow-violet transition-colors",
          isSelected &&
            "border-[var(--editorial-accent-border)] ring-1 ring-[var(--editorial-accent-border)]"
        )}
      >
        <CardHeader className="space-y-2 p-4 pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
              {onToggleSelect && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(idea.id)}
                  aria-label={`Select ${idea.title} for combine`}
                  title="Select for Combine"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-border accent-[var(--editorial-accent)]"
                />
              )}
              <CardTitle className="font-serif text-base font-normal leading-snug text-foreground">
                {idea.title}
              </CardTitle>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void handleCopy()}
                aria-label="Copy idea"
                className="h-6 w-6 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={openEditDialog}
                aria-label="Edit idea"
                className="h-6 w-6 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Pencil className="size-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={busyAction === "delete"}
                onClick={() => void handleDelete()}
                aria-label="Delete idea"
                className="h-6 w-6 rounded-md text-muted-foreground hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-300"
              >
                {busyAction === "delete" ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Trash2 className="size-3" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className={cn(
                "h-4 rounded-full px-2 text-[10px]",
                statusMeta.badgeClass
              )}
            >
              {statusMeta.label}
            </Badge>
            {idea.category && (
              <Badge
                variant="outline"
                className="h-4 rounded-full border-border bg-secondary px-2 text-[10px] text-foreground/85"
              >
                {idea.category}
              </Badge>
            )}
            {idea.priority !== null && (
              <Badge
                variant="outline"
                className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 font-mono text-[10px] text-[var(--editorial-accent)]"
              >
                P{idea.priority}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-4 pt-0">
          {idea.description && (
            <CardDescription className="text-xs leading-relaxed text-muted-foreground">
              {idea.description}
            </CardDescription>
          )}

          {idea.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {idea.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="h-4 rounded-full border-border bg-background px-2 text-[10px] text-muted-foreground"
                >
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {(parentTitle || childCount > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
              {parentTitle && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 py-0.5 text-[var(--editorial-accent)]">
                  <GitBranch className="size-2.5" />
                  <span className="max-w-[180px] truncate">
                    From: {parentTitle}
                  </span>
                </span>
              )}
              {childCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-muted-foreground">
                  <GitBranch className="size-2.5" />
                  <span>
                    {childCount} branch{childCount === 1 ? "" : "es"}
                  </span>
                </span>
              )}
            </div>
          )}

          {onRefineAction && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRefineAction("expand", idea)}
                className="h-6 gap-1 rounded-full border-border bg-secondary/50 px-2.5 text-[10px] text-foreground/85 hover:border-[var(--editorial-accent-border)] hover:bg-[var(--editorial-accent-soft)]"
              >
                <ArrowUpRight className="size-2.5 text-[var(--editorial-accent)]" />
                <span>Expand</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRefineAction("challenge", idea)}
                className="h-6 gap-1 rounded-full border-border bg-secondary/50 px-2.5 text-[10px] text-foreground/85 hover:border-amber-500/45 hover:bg-amber-500/12"
              >
                <ShieldAlert className="size-2.5 text-amber-500" />
                <span>Challenge</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRefineAction("reframe", idea)}
                className="h-6 gap-1 rounded-full border-border bg-secondary/50 px-2.5 text-[10px] text-foreground/85 hover:border-emerald-500/45 hover:bg-emerald-500/12"
              >
                <RefreshCw className="size-2.5 text-emerald-500" />
                <span>Reframe</span>
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
            <div
              className="flex items-center gap-0.5"
              aria-label="Priority rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (idea.priority ?? 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handlePriorityClick(star)}
                    title={`Set priority P${star}${
                      idea.priority === star ? " (click to clear)" : ""
                    }`}
                    aria-label={`Set priority ${star}`}
                    className="rounded p-0.5 text-muted-foreground transition-colors hover:text-[var(--editorial-accent)]"
                  >
                    <Star
                      className={cn(
                        "size-3.5",
                        active
                          ? "fill-[var(--editorial-accent)] text-[var(--editorial-accent)]"
                          : "text-muted-foreground/45"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <Select
              value={idea.status}
              onValueChange={(val) => void handleStatusChange(val as IdeaStatus)}
              disabled={busyAction !== null}
            >
              <SelectTrigger
                aria-label="Change idea status"
                className="h-6 w-[112px] rounded-full border-border bg-background px-2.5 text-[11px] text-foreground"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border bg-popover text-popover-foreground">
                <SelectItem value="raw" className="text-xs">
                  Raw
                </SelectItem>
                <SelectItem value="refined" className="text-xs">
                  Refined
                </SelectItem>
                <SelectItem value="actionable" className="text-xs">
                  Actionable
                </SelectItem>
                <SelectItem value="archived" className="text-xs">
                  Archived
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-2xl border-border bg-card text-foreground sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-normal">
              Edit Idea Card
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Refine the title, summary, classification, tags, or priority score.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3">
            {editError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200">
                {editError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground/85">
                Title
              </label>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                required
                className="h-9 rounded-xl border-border bg-background text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground/85">
                Description
              </label>
              <Textarea
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                rows={3}
                className="rounded-xl border-border bg-background text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground/85">
                  Category
                </label>
                <Input
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  placeholder="e.g. Product, Growth"
                  className="h-9 rounded-xl border-border bg-background text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground/85">
                  Status
                </label>
                <Select
                  value={draftStatus}
                  onValueChange={(val) => setDraftStatus(val as IdeaStatus)}
                >
                  <SelectTrigger className="h-9 rounded-xl border-border bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border bg-popover text-popover-foreground">
                    <SelectItem value="raw" className="text-xs">
                      Raw
                    </SelectItem>
                    <SelectItem value="refined" className="text-xs">
                      Refined
                    </SelectItem>
                    <SelectItem value="actionable" className="text-xs">
                      Actionable
                    </SelectItem>
                    <SelectItem value="archived" className="text-xs">
                      Archived
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground/85">
                  Tags (comma-separated)
                </label>
                <Input
                  value={draftTags}
                  onChange={(e) => setDraftTags(e.target.value)}
                  placeholder="ai, b2b, mvp"
                  className="h-9 rounded-xl border-border bg-background text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground/85">
                  Priority
                </label>
                <Select
                  value={draftPriority ? String(draftPriority) : "none"}
                  onValueChange={(val) =>
                    setDraftPriority(val === "none" ? null : Number(val))
                  }
                >
                  <SelectTrigger className="h-9 rounded-xl border-border bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border bg-popover text-popover-foreground">
                    <SelectItem value="none" className="text-xs">
                      Unrated
                    </SelectItem>
                    <SelectItem value="5" className="text-xs">
                      P5 — Critical
                    </SelectItem>
                    <SelectItem value="4" className="text-xs">
                      P4 — High
                    </SelectItem>
                    <SelectItem value="3" className="text-xs">
                      P3 — Medium
                    </SelectItem>
                    <SelectItem value="2" className="text-xs">
                      P2 — Low
                    </SelectItem>
                    <SelectItem value="1" className="text-xs">
                      P1 — Someday
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditOpen(false)}
                className="h-8 rounded-full border-border bg-secondary text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busyAction === "edit"}
                className="h-8 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
              >
                {busyAction === "edit" ? "Saving..." : "Save Card"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
