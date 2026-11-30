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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    badgeClass: "border-zinc-700 bg-[#18181b] text-zinc-300",
  },
  refined: {
    label: "Refined",
    badgeClass: "border-[#8b5cf6]/45 bg-[#8b5cf6]/15 text-[#c4b5fd]",
  },
  actionable: {
    label: "Actionable",
    badgeClass: "border-emerald-500/45 bg-emerald-500/15 text-emerald-300",
  },
  archived: {
    label: "Archived",
    badgeClass: "border-zinc-800 bg-[#111114] text-zinc-500",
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
  const [draftDescription, setDraftDescription] = useState(idea.description ?? "");
  const [draftCategory, setDraftCategory] = useState(idea.category ?? "");
  const [draftTags, setDraftTags] = useState(idea.tags.join(", "));
  const [draftStatus, setDraftStatus] = useState<IdeaStatus>(idea.status);
  const [draftPriority, setDraftPriority] = useState<number | null>(idea.priority);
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
          "rounded-[4px] border-border studio-surface glow-violet transition-colors",
          isSelected && "border-[#8b5cf6] ring-1 ring-[#8b5cf6]/40"
        )}
      >
        <CardHeader className="space-y-2 p-3.5 pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
              {onToggleSelect && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(idea.id)}
                  aria-label={`Select ${idea.title} for combine`}
                  title="Select for Combine"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[2px] border-border bg-[#09090b] accent-[#8b5cf6]"
                />
              )}
              <CardTitle className="text-sm font-medium leading-snug text-foreground">
                {idea.title}
              </CardTitle>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void handleCopy()}
                aria-label="Copy idea"
                className="h-6 w-6 rounded-[4px] text-zinc-400 hover:bg-[#1c1c1f] hover:text-zinc-100"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-400" />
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
                className="h-6 w-6 rounded-[4px] text-zinc-400 hover:bg-[#1c1c1f] hover:text-zinc-100"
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
                className="h-6 w-6 rounded-[4px] text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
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
              className={cn("h-4 rounded-[2px] px-1.5 text-[10px]", statusMeta.badgeClass)}
            >
              {statusMeta.label}
            </Badge>
            {idea.category && (
              <Badge
                variant="outline"
                className="h-4 rounded-[2px] border-border bg-[#18181b] px-1.5 text-[10px] text-zinc-300"
              >
                {idea.category}
              </Badge>
            )}
            {idea.priority !== null && (
              <Badge
                variant="outline"
                className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 font-mono text-[10px] text-[#a78bfa]"
              >
                P{idea.priority}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-3.5 pt-0">
          {idea.description && (
            <CardDescription className="text-xs leading-relaxed text-zinc-300/90">
              {idea.description}
            </CardDescription>
          )}

          {idea.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {idea.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="h-4 rounded-[2px] border-border bg-[#09090b] px-1.5 text-[10px] text-zinc-400"
                >
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {(parentTitle || childCount > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
              {parentTitle && (
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-1.5 py-0.5 text-[#c4b5fd]">
                  <GitBranch className="size-2.5" />
                  <span className="max-w-[180px] truncate">
                    From: {parentTitle}
                  </span>
                </span>
              )}
              {childCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-border bg-[#09090b] px-1.5 py-0.5 text-zinc-400">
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
                className="h-6 gap-1 rounded-[4px] border-border bg-[#09090b] px-2 text-[10px] text-zinc-300 hover:border-[#8b5cf6]/45 hover:bg-[#8b5cf6]/15 hover:text-white"
              >
                <ArrowUpRight className="size-2.5 text-[#a78bfa]" />
                <span>Expand</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRefineAction("challenge", idea)}
                className="h-6 gap-1 rounded-[4px] border-border bg-[#09090b] px-2 text-[10px] text-zinc-300 hover:border-amber-500/45 hover:bg-amber-500/15 hover:text-amber-200"
              >
                <ShieldAlert className="size-2.5 text-amber-400" />
                <span>Challenge</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRefineAction("reframe", idea)}
                className="h-6 gap-1 rounded-[4px] border-border bg-[#09090b] px-2 text-[10px] text-zinc-300 hover:border-emerald-500/45 hover:bg-emerald-500/15 hover:text-emerald-200"
              >
                <RefreshCw className="size-2.5 text-emerald-400" />
                <span>Reframe</span>
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
            <div className="flex items-center gap-0.5" aria-label="Priority rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (idea.priority ?? 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handlePriorityClick(star)}
                    title={`Set priority P${star}${idea.priority === star ? " (click to clear)" : ""}`}
                    aria-label={`Set priority ${star}`}
                    className="rounded-[2px] p-0.5 text-zinc-500 transition-colors hover:text-[#a78bfa]"
                  >
                    <Star
                      className={cn(
                        "size-3.5",
                        active ? "fill-[#a78bfa] text-[#a78bfa]" : "text-zinc-600"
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
                className="h-6 w-[112px] rounded-[4px] border-border bg-[#09090b] px-2 text-[11px] text-zinc-300"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-[#141417] text-zinc-200">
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
        <DialogContent className="border-border bg-[#141417] text-foreground sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Idea Card</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Refine the title, summary, classification, tags, or priority score.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3">
            {editError && (
              <div className="rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {editError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-300">Title</label>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                required
                className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-300">Description</label>
              <Textarea
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                rows={3}
                className="rounded-[4px] border-border bg-[#09090b] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-300">Category</label>
                <Input
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  placeholder="e.g. Product, Growth"
                  className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-300">Status</label>
                <Select
                  value={draftStatus}
                  onValueChange={(val) => setDraftStatus(val as IdeaStatus)}
                >
                  <SelectTrigger className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-[#141417] text-zinc-200">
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
                <label className="text-xs font-medium text-zinc-300">
                  Tags (comma-separated)
                </label>
                <Input
                  value={draftTags}
                  onChange={(e) => setDraftTags(e.target.value)}
                  placeholder="ai, b2b, mvp"
                  className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-300">Priority</label>
                <Select
                  value={draftPriority ? String(draftPriority) : "none"}
                  onValueChange={(val) =>
                    setDraftPriority(val === "none" ? null : Number(val))
                  }
                >
                  <SelectTrigger className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-[#141417] text-zinc-200">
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
                className="h-8 rounded-[4px] border-border bg-[#18181b] text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busyAction === "edit"}
                className="h-8 rounded-[4px] bg-[#8b5cf6] text-xs text-white hover:bg-[#7c3aed]"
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
