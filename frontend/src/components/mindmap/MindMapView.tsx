"use client";

import "@xyflow/react/dist/style.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/lib/router";
import {
  Background,
  BackgroundVariant,
  Controls,
  type Edge,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import {
  AlertCircle,
  Archive,
  GitBranch,
  Lightbulb,
  Loader2,
  Maximize2,
  MessageSquare,
  Network,
  Orbit,
  RefreshCw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";
import { mindMapNodeTypes } from "@/components/mindmap/MindMapNodes";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModels } from "@/hooks/useModels";
import {
  ApiError,
  clusterMindMapWithAi,
  getSessionMindMap,
  updateIdea,
} from "@/lib/api";
import {
  buildFlowElements,
  type MindMapFlowNode,
  type MindMapLayoutMode,
} from "@/lib/mindmapLayout";
import { cn } from "@/lib/utils";
import type { IdeaStatus, MindMapResponse } from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function MindMapCanvasInner({ sessionId }: { sessionId: string }) {
  const isValidSession = UUID_REGEX.test(sessionId);
  const { selectedModel } = useModels();
  const { isDark } = useTheme();
  const { fitView } = useReactFlow();

  const [mindmap, setMindmap] = useState<MindMapResponse | null>(null);
  const [layoutMode, setLayoutMode] = useState<MindMapLayoutMode>("tree");
  const layoutModeRef = useRef<MindMapLayoutMode>("tree");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(isValidSession);
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [isUpdatingIdea, setIsUpdatingIdea] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<MindMapFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const syncGraph = useCallback(
    (data: MindMapResponse, mode: MindMapLayoutMode) => {
      const { nodes: nextNodes, edges: nextEdges } = buildFlowElements(
        data,
        mode
      );
      setNodes(nextNodes);
      setEdges(nextEdges);
      requestAnimationFrame(() => {
        void fitView({ padding: 0.2, duration: 250 });
      });
    },
    [fitView, setEdges, setNodes]
  );

  const reloadGraph = useCallback(
    async (archivedFlag = includeArchived) => {
      if (!isValidSession) return;
      setError(null);
      setIsLoading(true);
      try {
        const res = await getSessionMindMap(sessionId, archivedFlag);
        setMindmap(res);
        syncGraph(res, layoutModeRef.current);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load session mind map."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [includeArchived, isValidSession, sessionId, syncGraph]
  );

  useEffect(() => {
    if (!isValidSession) return;
    let active = true;

    getSessionMindMap(sessionId, includeArchived)
      .then((res) => {
        if (!active) return;
        setMindmap(res);
        syncGraph(res, layoutModeRef.current);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load session mind map."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [includeArchived, isValidSession, sessionId, syncGraph]);

  async function handleAiOrganize() {
    if (!isValidSession || isOrganizing) return;
    setError(null);
    setNotice(null);
    setIsOrganizing(true);
    try {
      const res = await clusterMindMapWithAi(sessionId, {
        model: selectedModel,
        include_archived: includeArchived,
      });
      setMindmap(res);
      syncGraph(res, layoutMode);
      setNotice(
        res.method === "ai"
          ? `Organized ${res.total_ideas} ideas into ${res.branches.length} branches using ${res.model}.`
          : "Structured branches refreshed from your current categories."
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "AI clustering failed. Verify OpenRouter configuration."
      );
    } finally {
      setIsOrganizing(false);
    }
  }

  function handleLayoutSwitch(nextMode: MindMapLayoutMode) {
    layoutModeRef.current = nextMode;
    setLayoutMode(nextMode);
    if (mindmap) {
      syncGraph(mindmap, nextMode);
    }
  }

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  async function handleQuickIdeaUpdate(
    ideaId: string,
    patch: { status?: IdeaStatus; priority?: number | null }
  ) {
    setIsUpdatingIdea(true);
    setError(null);
    try {
      await updateIdea(ideaId, patch);
      await reloadGraph(includeArchived);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not update idea."
      );
    } finally {
      setIsUpdatingIdea(false);
    }
  }

  const frameworkLabel = mindmap
    ? mindmap.framework === "scamper"
      ? "SCAMPER"
      : mindmap.framework === "sixhats"
        ? "Six Hats"
        : mindmap.framework === "template"
          ? "Template"
          : "Freeform"
    : "Mind Map";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <SessionWorkspaceBar
        sessionId={sessionId}
        title={mindmap?.topic ?? "Mind Map"}
        frameworkLabel={frameworkLabel}
        extraActions={
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                !isValidSession ||
                isOrganizing ||
                (mindmap?.total_ideas ?? 0) === 0
              }
              onClick={() => void handleAiOrganize()}
              className="h-7 gap-1.5 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[11px] text-[var(--editorial-accent)] hover:opacity-85"
            >
              {isOrganizing ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Sparkles className="size-3" />
              )}
              <span className="hidden sm:inline">
                {isOrganizing ? "Organizing..." : "AI Organize"}
              </span>
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/85 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-0.5 rounded-full border border-border bg-secondary/75 p-0.5">
            <button
              type="button"
              onClick={() => handleLayoutSwitch("tree")}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors",
                layoutMode === "tree"
                  ? "bg-card font-medium text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <GitBranch className="size-3" />
              <span>Tree</span>
            </button>
            <button
              type="button"
              onClick={() => handleLayoutSwitch("radial")}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors",
                layoutMode === "radial"
                  ? "bg-card font-medium text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Orbit className="size-3" />
              <span>Radial</span>
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fitView({ padding: 0.2, duration: 250 })}
            className="h-7 gap-1 rounded-full border-border bg-card text-[11px] text-foreground"
          >
            <Maximize2 className="size-3" />
            <span>Fit View</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIncludeArchived((prev) => !prev)}
            className={cn(
              "h-7 gap-1 rounded-full border-border text-[11px]",
              includeArchived
                ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]"
                : "bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            <Archive className="size-3" />
            <span>Archived</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => void reloadGraph(includeArchived)}
            aria-label="Refresh mind map"
            className="h-7 gap-1 rounded-full border-border bg-card text-[11px] text-foreground"
          >
            <RefreshCw className={cn("size-3", isLoading && "animate-spin")} />
            <span>Refresh</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground" />
            Raw
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--editorial-accent)]" />
            Refined
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Actionable
          </span>
          {mindmap && (
            <Badge
              variant="outline"
              className="h-5 rounded-full border-border bg-secondary px-2 font-mono text-[10px] text-foreground"
            >
              {mindmap.branches.length} branches · {mindmap.total_ideas} ideas
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200 sm:mx-6">
          <AlertCircle className="size-4 shrink-0 text-red-500 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-3.5 py-2 text-xs text-foreground sm:mx-6">
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 shrink-0 text-[var(--editorial-accent)]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {!isValidSession ? (
          <div className="m-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <Network className="mb-2 size-6 text-[var(--editorial-accent)]" />
            <p className="text-sm font-medium text-foreground">
              Select a brainstorm session to view its interactive Mind Map
            </p>
            <Link
              href="/chat"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              <MessageSquare className="size-3.5" />
              Go to Chat
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin text-[var(--editorial-accent)]" />
            Building interactive Mind Map...
          </div>
        ) : (
          <>
            <div className="relative flex-1 bg-background">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={mindMapNodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
                onPaneClick={() => setSelectedNodeId(null)}
                forceColorMode={isDark ? "dark" : "light"}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.25}
                maxZoom={2}
                proOptions={{ hideAttribution: true }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  color={isDark ? "#232336" : "#d6dced"}
                  gap={22}
                  size={1.2}
                />
                <Controls showInteractive={false} />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(node) => {
                    const data = node.data as
                      | MindMapFlowNode["data"]
                      | undefined;
                    if (data?.kind === "topic")
                      return isDark ? "#a78bfa" : "#6d28d9";
                    if (data?.kind === "branch") return "#0ea5e9";
                    if (data?.status === "actionable") return "#10b981";
                    if (data?.status === "refined")
                      return isDark ? "#a78bfa" : "#6d28d9";
                    return isDark ? "#64748b" : "#94a3b8";
                  }}
                  maskColor={
                    isDark
                      ? "rgba(7, 7, 12, 0.72)"
                      : "rgba(247, 248, 252, 0.72)"
                  }
                  className="!rounded-xl !border !border-border !bg-card"
                />
              </ReactFlow>

              {mindmap && mindmap.total_ideas === 0 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-4">
                  <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-full border border-border bg-card/95 px-4 py-2 text-xs shadow-lg backdrop-blur-md">
                    <Lightbulb className="size-4 text-[var(--editorial-accent)]" />
                    <span className="text-muted-foreground">
                      No ideas on this session yet. Extract ideas in Chat or add
                      them on the Idea Board.
                    </span>
                    <Link
                      href={`/ideas/${encodeURIComponent(sessionId)}`}
                      className="rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground hover:opacity-90"
                    >
                      Open Idea Board
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {selectedNode && (
              <aside className="flex w-80 shrink-0 flex-col justify-between border-l border-border bg-card p-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                    <div className="space-y-1">
                      <Badge
                        variant="outline"
                        className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 text-[10px] uppercase text-[var(--editorial-accent)]"
                      >
                        {selectedNode.data.kind}
                      </Badge>
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {selectedNode.data.label}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(null)}
                      aria-label="Close details panel"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {selectedNode.data.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {selectedNode.data.description}
                    </p>
                  )}

                  {selectedNode.data.category && (
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Branch / Category
                      </span>
                      <div>
                        <Badge
                          variant="outline"
                          className="rounded-full border-border bg-secondary text-xs text-foreground"
                        >
                          {selectedNode.data.category}
                        </Badge>
                      </div>
                    </div>
                  )}

                  {selectedNode.data.tags.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Tags
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {selectedNode.data.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="h-4 rounded-full border-border bg-background px-2 text-[10px] text-muted-foreground"
                          >
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedNode.data.kind === "idea" &&
                    selectedNode.data.idea_id && (
                      <div className="space-y-3 border-t border-border pt-3">
                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            Status
                          </span>
                          <Select
                            value={selectedNode.data.status ?? "raw"}
                            disabled={isUpdatingIdea}
                            onValueChange={(val) =>
                              void handleQuickIdeaUpdate(
                                selectedNode.data.idea_id!,
                                {
                                  status: val as IdeaStatus,
                                }
                              )
                            }
                          >
                            <SelectTrigger className="h-8 rounded-xl border-border bg-background text-xs">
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

                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            Priority
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => {
                              const active =
                                (selectedNode.data.priority ?? 0) >= star;
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  disabled={isUpdatingIdea}
                                  onClick={() =>
                                    void handleQuickIdeaUpdate(
                                      selectedNode.data.idea_id!,
                                      {
                                        priority:
                                          selectedNode.data.priority === star
                                            ? null
                                            : star,
                                      }
                                    )
                                  }
                                  aria-label={`Set priority ${star}`}
                                  className="rounded p-1 text-muted-foreground hover:text-[var(--editorial-accent)]"
                                >
                                  <Star
                                    className={cn(
                                      "size-4",
                                      active
                                        ? "fill-[var(--editorial-accent)] text-[var(--editorial-accent)]"
                                        : "text-muted-foreground/45"
                                    )}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                </div>

                <div className="space-y-2 border-t border-border pt-3">
                  <Link
                    href={`/ideas/${encodeURIComponent(sessionId)}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
                  >
                    <Lightbulb className="size-3.5" />
                    <span>Open on Idea Board</span>
                  </Link>
                  <Link
                    href={`/chat/${encodeURIComponent(sessionId)}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-2 text-xs text-foreground hover:bg-accent"
                  >
                    <MessageSquare className="size-3.5" />
                    <span>Continue in Chat</span>
                  </Link>
                </div>
              </aside>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function MindMapView({ sessionId }: { sessionId: string }) {
  return (
    <ReactFlowProvider>
      <MindMapCanvasInner sessionId={sessionId} />
    </ReactFlowProvider>
  );
}
