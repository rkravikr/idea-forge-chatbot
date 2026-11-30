"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Layers, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { TemplateCard } from "@/components/templates/TemplateCard";
import { useTemplates } from "@/hooks/useTemplates";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Template } from "@/types";

export function TemplatePicker() {
  const {
    templates,
    isLoading,
    pickerOpen,
    setPickerOpen,
    createTemplate,
    deleteTemplate,
    startFromTemplate,
  } = useTemplates();

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [topic, setTopic] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("custom");
  const [customDescription, setCustomDescription] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        templates
          .map((t) => t.category?.trim().toLowerCase())
          .filter((c): c is string => Boolean(c))
      )
    );
    return ["all", ...unique];
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === "all") return templates;
    return templates.filter(
      (t) => t.category?.trim().toLowerCase() === selectedCategory
    );
  }, [templates, selectedCategory]);

  async function handleSelectTemplate(template: Template) {
    setFormError(null);
    setBusyId(template.id);
    try {
      await startFromTemplate(template, topic);
      setTopic("");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to start template session."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteTemplate(template: Template) {
    setFormError(null);
    setBusyId(template.id);
    try {
      await deleteTemplate(template.id);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to delete template."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!customName.trim() || !customPrompt.trim()) {
      setFormError("Template name and system guidance prompt are required.");
      return;
    }

    setBusyId("creating");
    try {
      await createTemplate({
        name: customName.trim(),
        category: customCategory.trim() || "custom",
        description: customDescription.trim() || null,
        system_prompt: customPrompt.trim(),
      });
      setCustomName("");
      setCustomDescription("");
      setCustomPrompt("");
      setShowCreateForm(false);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to create template."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
      <DialogContent className="max-w-3xl rounded-[4px] border-border bg-[#111114] p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                <Layers className="size-4 text-[#a78bfa]" />
                Brainstorming Templates
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                Launch a structured ideation session or create your own reusable template.
              </DialogDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setFormError(null);
                setShowCreateForm((prev) => !prev);
              }}
              className="h-7 rounded-[4px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 text-xs text-[#a78bfa] hover:bg-[#8b5cf6]/20"
            >
              <Plus className="mr-1 size-3.5" />
              {showCreateForm ? "Browse Templates" : "Create Custom"}
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4 p-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-400" />
              <span>{formError}</span>
            </div>
          )}

          {showCreateForm ? (
            <form onSubmit={handleCreateCustom} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="tpl-name" className="text-xs font-medium text-zinc-300">
                    Template Name
                  </label>
                  <Input
                    id="tpl-name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. SaaS Pricing Models"
                    className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tpl-cat" className="text-xs font-medium text-zinc-300">
                    Category
                  </label>
                  <Input
                    id="tpl-cat"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="custom"
                    className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="tpl-desc" className="text-xs font-medium text-zinc-300">
                  Description (optional)
                </label>
                <Input
                  id="tpl-desc"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Short summary of what this template helps brainstorm..."
                  className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="tpl-prompt" className="text-xs font-medium text-zinc-300">
                  System Guidance Prompt
                </label>
                <Textarea
                  id="tpl-prompt"
                  rows={4}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Instruct the AI on perspective, criteria, and output style..."
                  className="rounded-[4px] border-border bg-[#09090b] text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                  className="h-8 rounded-[4px] border-border bg-[#09090b] text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={busyId === "creating"}
                  className="h-8 rounded-[4px] bg-[#8b5cf6] text-xs text-white hover:bg-[#7c3aed]"
                >
                  {busyId === "creating" ? "Saving..." : "Save Custom Template"}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        "rounded-[4px] border px-2 py-1 text-[11px] capitalize transition-colors",
                        selectedCategory === cat
                          ? "border-[#8b5cf6]/50 bg-[#8b5cf6]/15 text-foreground"
                          : "border-border bg-[#18181b] text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Optional session topic..."
                  aria-label="Optional session topic"
                  className="h-8 w-full rounded-[4px] border-border bg-[#09090b] text-xs sm:w-56"
                />
              </div>

              <ScrollArea className="max-h-[420px] pr-2">
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin text-[#a78bfa]" />
                    <span>Loading templates...</span>
                  </div>
                ) : filteredTemplates.length === 0 ? (
                  <p className="py-10 text-center text-xs text-zinc-500">
                    No templates found in this category.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredTemplates.map((template) => (
                      <TemplateCard
                        key={template.id}
                        template={template}
                        isBusy={busyId !== null}
                        onSelect={(tpl) => void handleSelectTemplate(tpl)}
                        onDelete={(tpl) => void handleDeleteTemplate(tpl)}
                      />
                    ))}
                  </div>
                )}
              </ScrollArea>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
