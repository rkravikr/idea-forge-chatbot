"use client";

import "@xyflow/react/dist/style.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
      const { nodes: nextNodes, edges: nextEdges } = buildFlowElements(data, mode);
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
              disabled={!isValidSession || isOrganizing || (mindmap?.total_ideas ?? 0) === 0}
              onClick={() => void handleAiOrganize()}
              className="h-7 gap-1.5 rounded-[4px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 text-[11px] text-[#c4b5fd] hover:bg-[#8b5cf6]/20"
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

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[#0e0e11] px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 rounded-[4px] border border-border bg-[#141417] p-0.5">
            <button
              type="button"
              onClick={() => handleLayoutSwitch("tree")}
              className={cn(
                "flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] transition-colors",
                layoutMode === "tree"
                  ? "bg-[#8b5cf6]/20 font-medium text-foreground"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <GitBranch className="size-3" />
              <span>Tree</span>
            </button>
            <button
              type="button"
              onClick={() => handleLayoutSwitch("radial")}
              className={cn(
                "flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] transition-colors",
                layoutMode === "radial"
                  ? "bg-[#8b5cf6]/20 font-medium text-foreground"
                  : "text-zinc-400 hover:text-zinc-200"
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
            className="h-7 gap-1 rounded-[4px] border-border bg-[#141417] text-[11px] text-zinc-300"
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
              "h-7 gap-1 rounded-[4px] border-border text-[11px]",
              includeArchived
                ? "border-[#8b5cf6]/45 bg-[#8b5cf6]/15 text-[#c4b5fd]"
                : "bg-[#141417] text-zinc-400 hover:text-zinc-200"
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
            className="h-7 gap-1 rounded-[4px] border-border bg-[#141417] text-[11px] text-zinc-300"
          >
            <RefreshCw className={cn("size-3", isLoading && "animate-spin")} />
            <span>Refresh</span>
          </Button>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-zinc-400" />
            Raw
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#a78bfa]" />
            Refined
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Actionable
          </span>
          {mindmap && (
            <Badge
              variant="outline"
              className="h-5 rounded-[2px] border-border bg-[#141417] px-1.5 font-mono text-[10px] text-zinc-300"
            >
              {mindmap.branches.length} branches · {mindmap.total_ideas} ideas
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200 sm:mx-6">
          <AlertCircle className="size-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-[4px] border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-3 py-2 text-xs text-zinc-200 sm:mx-6">
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 shrink-0 text-[#a78bfa]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-zinc-400 hover:text-zinc-100"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main Canvas + Inspector */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {!isValidSession ? (
          <div className="m-6 flex flex-1 flex-col items-center justify-center rounded-[4px] border border-dashed border-border bg-[#111114] p-8 text-center">
            <Network className="mb-2 size-6 text-[#a78bfa]" />
            <p className="text-sm font-medium text-foreground">
              Select a brainstorm session to view its interactive Mind Map
            </p>
            <Link
              href="/chat"
              className="mt-3 inline-flex items-center gap-1.5 rounded-[4px] bg-[#8b5cf6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7c3aed]"
            >
              <MessageSquare className="size-3.5" />
              Go to Chat
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin text-[#a78bfa]" />
            Building interactive Mind Map...
          </div>
        ) : (
          <>
            <div className="relative flex-1 bg-[#0b0b0e]">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={mindMapNodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
                onPaneClick={() => setSelectedNodeId(null)}
                forceColorMode="dark"
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.25}
                maxZoom={2}
                proOptions={{ hideAttribution: true }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  color="#27272a"
                  gap={20}
                  size={1}
                />
                <Controls showInteractive={false} />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(node) => {
                    const data = node.data as MindMapFlowNode["data"] | undefined;
                    if (data?.kind === "topic") return "#8b5cf6";
                    if (data?.kind === "branch") return "#22d3ee";
                    if (data?.status === "actionable") return "#34d399";
                    if (data?.status === "refined") return "#a78bfa";
                    return "#52525b";
                  }}
                  maskColor="rgba(9, 9, 11, 0.72)"
                  className="!border !border-border !bg-[#111114]"
                />
              </ReactFlow>

              {mindmap && mindmap.total_ideas === 0 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-4">
                  <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-[4px] border border-border bg-[#141417]/95 px-4 py-2.5 text-xs shadow-lg">
                    <Lightbulb className="size-4 text-[#a78bfa]" />
                    <span className="text-zinc-300">
                      No ideas on this session yet. Extract ideas in Chat or add them on the Idea Board.
                    </span>
                    <Link
                      href={`/ideas/${encodeURIComponent(sessionId)}`}
                      className="rounded-[4px] bg-[#8b5cf6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#7c3aed]"
                    >
                      Open Idea Board
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {selectedNode && (
              <aside className="flex w-80 shrink-0 flex-col justify-between border-l border-border bg-[#111114] p-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                    <div className="space-y-1">
                      <Badge
                        variant="outline"
                        className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] uppercase text-[#c4b5fd]"
                      >
                        {selectedNode.data.kind}
                      </Badge>
                      <h3 className="text-sm font-semibold text-foreground">
                        {selectedNode.data.label}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(null)}
                      aria-label="Close details panel"
                      className="text-zinc-400 hover:text-zinc-100"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {selectedNode.data.description && (
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {selectedNode.data.description}
                    </p>
                  )}

                  {selectedNode.data.category && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Branch / Category
                      </span>
                      <div>
                        <Badge
                          variant="outline"
                          className="rounded-[2px] border-border bg-[#18181b] text-xs text-zinc-200"
                        >
                          {selectedNode.data.category}
                        </Badge>
                      </div>
                    </div>
                  )}

                  {selectedNode.data.tags.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Tags
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {selectedNode.data.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="h-4 rounded-[2px] border-border bg-[#09090b] px-1.5 text-[10px] text-zinc-400"
                          >
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedNode.data.kind === "idea" && selectedNode.data.idea_id && (
                    <div className="space-y-3 border-t border-border pt-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Status
                        </span>
                        <Select
                          value={selectedNode.data.status ?? "raw"}
                          disabled={isUpdatingIdea}
                          onValueChange={(val) =>
                            void handleQuickIdeaUpdate(selectedNode.data.idea_id!, {
                              status: val as IdeaStatus,
                            })
                          }
                        >
                          <SelectTrigger className="h-7 rounded-[4px] border-border bg-[#09090b] text-xs">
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

                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Priority
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = (selectedNode.data.priority ?? 0) >= star;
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
                                className="rounded-[2px] p-1 text-zinc-500 hover:text-[#a78bfa]"
                              >
                                <Star
                                  className={cn(
                                    "size-4",
                                    active
                                      ? "fill-[#a78bfa] text-[#a78bfa]"
                                      : "text-zinc-600"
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
                    className="flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#8b5cf6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7c3aed]"
                  >
                    <Lightbulb className="size-3.5" />
                    <span>Open on Idea Board</span>
                  </Link>
                  <Link
                    href={`/chat/${encodeURIComponent(sessionId)}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-[#18181b] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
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
