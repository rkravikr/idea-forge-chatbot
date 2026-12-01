"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { ApiError } from "@/lib/api";
import type { Idea, IdeaCreatePayload, IdeaStatus } from "@/types";

interface CreateIdeaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (payload: IdeaCreatePayload) => Promise<Idea>;
}

export function CreateIdeaDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateIdeaDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [priority, setPriority] = useState<string>("3");
  const [status, setStatus] = useState<IdeaStatus>("raw");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("");
    setTagsText("");
    setPriority("3");
    setStatus("raw");
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setFormError("Please enter an idea title.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await onCreate({
        title: cleanedTitle,
        description: description.trim() || null,
        category: category.trim() || null,
        tags,
        priority: priority === "none" ? null : Number(priority),
        status,
      });
      resetForm();
      onOpenChange(false);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to create idea card."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm();
        onOpenChange(next);
      }}
    >
      <DialogContent className="rounded-2xl border-border bg-card text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-semibold">
            <Plus className="size-4 text-[var(--editorial-accent)]" />
            <span>Add Idea Card</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Capture a manual idea directly onto this session&apos;s Idea Board.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {formError && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200">
              {formError}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground/85">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Zero-waste returnable coffee cup network"
              required
              className="h-9 rounded-xl border-border bg-background text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground/85">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how it works, target user, or key value proposition..."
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
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Product, Operations, UX..."
                className="h-9 rounded-xl border-border bg-background text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground/85">
                Status
              </label>
              <Select
                value={status}
                onValueChange={(val) => setStatus(val as IdeaStatus)}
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
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="sustainability, b2c, pilot"
                className="h-9 rounded-xl border-border bg-background text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground/85">
                Priority
              </label>
              <Select value={priority} onValueChange={setPriority}>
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
              onClick={() => onOpenChange(false)}
              className="h-8 rounded-full border-border bg-secondary text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="h-8 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
            >
              {isSaving ? "Creating..." : "Create Idea"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
