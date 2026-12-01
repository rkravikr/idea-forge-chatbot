"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  AlertCircle,
  Archive,
  Columns3,
  GitMerge,
  LayoutGrid,
  Lightbulb,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { CreateIdeaDialog } from "@/components/ideas/CreateIdeaDialog";
import { RefineIdeaDialog } from "@/components/ideas/IdeaActions";
import { IdeaCard } from "@/components/ideas/IdeaCard";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIdeas } from "@/hooks/useIdeas";
import { cn } from "@/lib/utils";
import type { Idea, IdeaStatus, RefinementAction } from "@/types";

const PRIMARY_COLUMNS: Array<{
  status: IdeaStatus;
  label: string;
  emptyHint: string;
}> = [
  {
    status: "raw",
    label: "Raw Ideas",
    emptyHint:
      "Brainstorm in Chat or extract ideas to populate raw concepts.",
  },
  {
    status: "refined",
    label: "Refined",
    emptyHint:
      "Move promising ideas here as you sharpen and structure them.",
  },
  {
    status: "actionable",
    label: "Actionable",
    emptyHint:
      "Promote validated concepts ready for prototyping or execution.",
  },
];

interface IdeaBoardProps {
  sessionId: string;
}

export function IdeaBoard({ sessionId }: IdeaBoardProps) {
  const {
    isValidSession,
    ideas,
    sessionMeta,
    isLoading,
    isExtracting,
    isRefining,
    error,
    extractNotice,
    clearNotice,
    addIdea,
    patchIdea,
    removeIdea,
    runExtraction,
    refineSelectedIdeas,
  } = useIdeas(sessionId);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"board" | "grid">("board");
  const [showArchived, setShowArchived] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [refineOpen, setRefineOpen] = useState(false);
  const [refineAction, setRefineAction] = useState<RefinementAction>("expand");
  const [refineTargetIds, setRefineTargetIds] = useState<string[]>([]);

  const ideaTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const idea of ideas) {
      map.set(idea.id, idea.title);
    }
    return map;
  }, [ideas]);

  const childCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const idea of ideas) {
      if (idea.parent_idea_id) {
        counts.set(
          idea.parent_idea_id,
          (counts.get(idea.parent_idea_id) ?? 0) + 1
        );
      }
    }
    return counts;
  }, [ideas]);

  const refineTargets = useMemo(() => {
    const idSet = new Set(refineTargetIds);
    return ideas.filter((item) => idSet.has(item.id));
  }, [ideas, refineTargetIds]);

  function toggleSelectIdea(ideaId: string) {
    setSelectedIds((prev) =>
      prev.includes(ideaId)
        ? prev.filter((id) => id !== ideaId)
        : prev.length < 6
          ? [...prev, ideaId]
          : prev
    );
  }

  function openSingleRefinement(
    action: "expand" | "challenge" | "reframe",
    idea: Idea
  ) {
    setRefineAction(action);
    setRefineTargetIds([idea.id]);
    setRefineOpen(true);
  }

  function openCombineRefinement() {
    if (selectedIds.length < 2) return;
    setRefineAction("combine");
    setRefineTargetIds(selectedIds);
    setRefineOpen(true);
  }

  async function handleDeleteIdea(ideaId: string) {
    await removeIdea(ideaId);
    setSelectedIds((prev) => prev.filter((id) => id !== ideaId));
  }

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const idea of ideas) {
      if (idea.category && idea.category.trim()) {
        unique.add(idea.category.trim());
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [ideas]);

  const filteredIdeas = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (!showArchived && idea.status === "archived") return false;
      if (
        categoryFilter !== "all" &&
        (idea.category ?? "").trim().toLowerCase() !==
          categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        idea.title,
        idea.description ?? "",
        idea.category ?? "",
        idea.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [categoryFilter, ideas, searchQuery, showArchived]);

  const archivedCount = useMemo(
    () => ideas.filter((idea) => idea.status === "archived").length,
    [ideas]
  );

  const columnsToRender = useMemo(() => {
    if (!showArchived) return PRIMARY_COLUMNS;
    return [
      ...PRIMARY_COLUMNS,
      {
        status: "archived" as IdeaStatus,
        label: "Archived",
        emptyHint: "No archived ideas in this session.",
      },
    ];
  }, [showArchived]);

  const frameworkLabel = sessionMeta
    ? sessionMeta.framework === "scamper"
      ? "SCAMPER"
      : sessionMeta.framework === "sixhats"
        ? "Six Hats"
        : sessionMeta.framework === "template"
          ? "Template"
          : sessionMeta.settings?.mode === "shower"
            ? "Idea Shower"
            : "Freeform"
    : "Session";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0">
        <SessionWorkspaceBar
          sessionId={sessionId}
          title={sessionMeta?.title ?? "Idea Board"}
          frameworkLabel={frameworkLabel}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                  Extracted Idea Board
                </h2>
                <Badge
                  variant="outline"
                  className="h-5 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 font-mono text-[10px] text-[var(--editorial-accent)]"
                >
                  {ideas.length} total
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Rate priority, organize status stages, edit cards, or extract ideas directly from your brainstorm chat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isValidSession && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isExtracting}
                  onClick={() => void runExtraction()}
                  className="h-8 gap-1.5 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-xs text-[var(--editorial-accent)] hover:opacity-85"
                >
                  {isExtracting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  <span>
                    {isExtracting ? "Extracting..." : "Extract from Chat"}
                  </span>
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                disabled={!isValidSession}
                onClick={() => setCreateOpen(true)}
                className="h-8 gap-1.5 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
              >
                <Plus className="size-3.5" />
                <span>New Idea</span>
              </Button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200">
              <AlertCircle className="size-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {extractNotice && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-3.5 py-2 text-xs text-foreground">
              <div className="flex items-center gap-2">
                <Sparkles className="size-3.5 shrink-0 text-[var(--editorial-accent)]" />
                <span>{extractNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearNotice}
                aria-label="Dismiss notice"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-2.5 shadow-2xs">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, notes, or tags..."
                  aria-label="Search ideas"
                  className="h-8 rounded-full border-border bg-background pl-8 text-xs"
                />
              </div>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger
                  aria-label="Filter by category"
                  className="h-8 w-[160px] rounded-full border-border bg-background text-xs"
                >
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border bg-popover text-popover-foreground">
                  <SelectItem value="all" className="text-xs">
                    All categories
                  </SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowArchived((prev) => !prev)}
                className={cn(
                  "h-8 gap-1.5 rounded-full border-border text-xs",
                  showArchived
                    ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]"
                    : "bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                <Archive className="size-3" />
                <span>Archived ({archivedCount})</span>
              </Button>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-border bg-secondary/70 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={cn(
                  "flex items-center gap-1 rounded-full px-3 py-1 text-[11px] transition-colors",
                  viewMode === "board"
                    ? "bg-card font-medium text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Columns3 className="size-3" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex items-center gap-1 rounded-full px-3 py-1 text-[11px] transition-colors",
                  viewMode === "grid"
                    ? "bg-card font-medium text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="size-3" />
                <span>Grid</span>
              </button>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-200">
                <GitMerge className="size-3.5 text-sky-600 dark:text-sky-300" />
                <span>
                  {selectedIds.length} idea{selectedIds.length === 1 ? "" : "s"}{" "}
                  selected
                  {selectedIds.length < 2
                    ? " — select at least 1 more to Combine into a hybrid"
                    : " — ready to synthesize"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIds([])}
                  className="h-7 rounded-full border-border bg-card text-xs"
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={selectedIds.length < 2}
                  onClick={openCombineRefinement}
                  className="h-7 gap-1.5 rounded-full bg-sky-600 text-xs text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  <GitMerge className="size-3" />
                  <span>Combine Ideas ({selectedIds.length})</span>
                </Button>
              </div>
            </div>
          )}

          {!isValidSession ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <Lightbulb className="mb-2 size-6 text-[var(--editorial-accent)]" />
              <p className="text-sm font-medium text-foreground">
                Select a valid brainstorm session to view its Idea Board
              </p>
              <Link
                href="/chat"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                <MessageSquare className="size-3.5" />
                Start a Brainstorm
              </Link>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center p-12 text-xs text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin text-[var(--editorial-accent)]" />
              Loading extracted idea cards...
            </div>
          ) : viewMode === "grid" ? (
            filteredIdeas.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                <Lightbulb className="mb-2 size-5 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No matching ideas yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Click &quot;Extract from Chat&quot; to pull concepts from your conversation or add one manually.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredIdeas.map((idea) => (
                  <IdeaCard
                    key={idea.id}
                    idea={idea}
                    parentTitle={
                      idea.parent_idea_id
                        ? (ideaTitleMap.get(idea.parent_idea_id) ?? null)
                        : null
                    }
                    childCount={childCountMap.get(idea.id) ?? 0}
                    isSelected={selectedIds.includes(idea.id)}
                    onToggleSelect={toggleSelectIdea}
                    onRefineAction={openSingleRefinement}
                    onUpdate={patchIdea}
                    onDelete={handleDeleteIdea}
                  />
                ))}
              </div>
            )
          ) : (
            <div
              className={cn(
                "grid gap-4",
                showArchived ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"
              )}
            >
              {columnsToRender.map((col) => {
                const items = filteredIdeas.filter(
                  (idea) => idea.status === col.status
                );
                return (
                  <div
                    key={col.status}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/40 p-3.5"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-foreground">
                        {col.label}
                      </span>
                      <Badge
                        variant="outline"
                        className="h-5 rounded-full border-border bg-card px-2 font-mono text-[10px] text-muted-foreground"
                      >
                        {items.length}
                      </Badge>
                    </div>

                    {items.length === 0 ? (
                      <div className="flex min-h-[130px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-4 text-center">
                        <Lightbulb className="mb-1.5 size-4 text-muted-foreground/60" />
                        <p className="text-xs text-muted-foreground">
                          {col.emptyHint}
                        </p>
                      </div>
                    ) : (
                      items.map((idea) => (
                        <IdeaCard
                          key={idea.id}
                          idea={idea}
                          parentTitle={
                            idea.parent_idea_id
                              ? (ideaTitleMap.get(idea.parent_idea_id) ?? null)
                              : null
                          }
                          childCount={childCountMap.get(idea.id) ?? 0}
                          isSelected={selectedIds.includes(idea.id)}
                          onToggleSelect={toggleSelectIdea}
                          onRefineAction={openSingleRefinement}
                          onUpdate={patchIdea}
                          onDelete={handleDeleteIdea}
                        />
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <CreateIdeaDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreate={addIdea}
        />

        <RefineIdeaDialog
          open={refineOpen}
          sessionId={sessionId}
          action={refineAction}
          targetIdeas={refineTargets}
          isSubmitting={isRefining}
          onOpenChange={(open) => {
            setRefineOpen(open);
            if (!open && refineAction === "combine") {
              setSelectedIds([]);
            }
          }}
          onActionChange={setRefineAction}
          onSubmit={refineSelectedIdeas}
        />
      </div>
    </div>
  );
}
