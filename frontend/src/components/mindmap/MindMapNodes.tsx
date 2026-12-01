"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps, type NodeTypes } from "@xyflow/react";
import { FolderTree, GitBranch, Lightbulb, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MindMapFlowNode } from "@/lib/mindmapLayout";
import { cn } from "@/lib/utils";
import type { IdeaStatus } from "@/types";

const STATUS_STYLE: Record<
  IdeaStatus,
  { border: string; dot: string; badge: string; label: string }
> = {
  raw: {
    border: "border-border",
    dot: "bg-muted-foreground",
    badge: "border-border bg-secondary text-muted-foreground",
    label: "Raw",
  },
  refined: {
    border: "border-[var(--editorial-accent-border)]",
    dot: "bg-[var(--editorial-accent)]",
    badge:
      "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]",
    label: "Refined",
  },
  actionable: {
    border: "border-emerald-500/45",
    dot: "bg-emerald-500",
    badge:
      "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    label: "Actionable",
  },
  archived: {
    border: "border-border/75",
    dot: "bg-muted-foreground/50",
    badge: "border-border bg-muted text-muted-foreground",
    label: "Archived",
  },
};

const TopicNodeComponent = memo(function TopicNode({
  data,
  selected,
}: NodeProps<MindMapFlowNode>) {
  return (
    <div
      className={cn(
        "min-w-[210px] max-w-[260px] rounded-2xl border border-[var(--editorial-accent-border)] bg-card px-4 py-3 text-left shadow-md transition-all",
        selected && "ring-2 ring-[var(--editorial-accent)]"
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--editorial-accent)]">
          <Sparkles className="size-3" />
          Central Topic
        </span>
        {data.category && (
          <Badge
            variant="outline"
            className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-1.5 text-[9px] uppercase text-[var(--editorial-accent)]"
          >
            {data.category}
          </Badge>
        )}
      </div>

      <p className="line-clamp-2 font-display text-base font-semibold leading-snug text-foreground">
        {data.label}
      </p>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-muted-foreground">
        <span>{data.child_count} branches</span>
        <span>•</span>
        <span>{data.idea_count} ideas</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-[var(--editorial-accent)] !bg-card"
      />
    </div>
  );
});

const BranchNodeComponent = memo(function BranchNode({
  data,
  selected,
}: NodeProps<MindMapFlowNode>) {
  return (
    <div
      className={cn(
        "min-w-[170px] max-w-[220px] rounded-xl border border-sky-500/40 bg-card px-3.5 py-2.5 shadow-sm transition-all",
        selected && "border-sky-500 ring-2 ring-sky-500/40"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-sky-500 !bg-card"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FolderTree className="size-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
          <span className="truncate text-xs font-semibold text-foreground">
            {data.label}
          </span>
        </div>
        <Badge
          variant="outline"
          className="h-4 shrink-0 rounded-full border-sky-500/35 bg-sky-500/10 px-1.5 font-mono text-[10px] text-sky-700 dark:text-sky-300"
        >
          {data.idea_count}
        </Badge>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-sky-500 !bg-card"
      />
    </div>
  );
});

const IdeaNodeComponent = memo(function IdeaNode({
  data,
  selected,
}: NodeProps<MindMapFlowNode>) {
  const status: IdeaStatus = data.status ?? "raw";
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.raw;

  return (
    <div
      className={cn(
        "w-[230px] rounded-xl border bg-card px-3.5 py-2.5 text-left shadow-xs transition-all hover:border-[var(--editorial-accent-border)]",
        style.border,
        selected &&
          "border-[var(--editorial-accent-border)] ring-2 ring-[var(--editorial-accent-border)]"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-[var(--editorial-accent)] !bg-card"
      />

      <div className="mb-1 flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} />
          <span className="truncate text-xs font-medium text-foreground">
            {data.label}
          </span>
        </div>
        {data.priority !== null && (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-1.5 font-mono text-[9px] text-[var(--editorial-accent)]">
            <Star className="size-2.5 fill-[var(--editorial-accent)] text-[var(--editorial-accent)]" />
            {data.priority}
          </span>
        )}
      </div>

      {data.description && (
        <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
          {data.description}
        </p>
      )}

      <div className="mt-2 flex items-center justify-between gap-1">
        <Badge
          variant="outline"
          className={cn("h-4 rounded-full px-1.5 text-[9px]", style.badge)}
        >
          {style.label}
        </Badge>

        {data.child_count > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--editorial-accent)]">
            <GitBranch className="size-2.5" />
            {data.child_count}
          </span>
        ) : (
          <Lightbulb className="size-3 text-muted-foreground/50" />
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-[var(--editorial-accent)] !bg-card"
      />
    </div>
  );
});

export const mindMapNodeTypes: NodeTypes = {
  topicNode: TopicNodeComponent,
  branchNode: BranchNodeComponent,
  ideaNode: IdeaNodeComponent,
};
