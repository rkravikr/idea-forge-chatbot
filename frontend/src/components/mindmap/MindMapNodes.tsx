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
    border: "border-zinc-700/90",
    dot: "bg-zinc-400",
    badge: "border-zinc-700 bg-[#18181b] text-zinc-300",
    label: "Raw",
  },
  refined: {
    border: "border-[#8b5cf6]/55",
    dot: "bg-[#a78bfa]",
    badge: "border-[#8b5cf6]/45 bg-[#8b5cf6]/15 text-[#c4b5fd]",
    label: "Refined",
  },
  actionable: {
    border: "border-emerald-500/55",
    dot: "bg-emerald-400",
    badge: "border-emerald-500/45 bg-emerald-500/15 text-emerald-300",
    label: "Actionable",
  },
  archived: {
    border: "border-zinc-800",
    dot: "bg-zinc-600",
    badge: "border-zinc-800 bg-[#111114] text-zinc-500",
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
        "min-w-[210px] max-w-[260px] rounded-[4px] border border-[#8b5cf6]/65 bg-[#141418] px-4 py-3 text-left shadow-[0_0_24px_rgba(139,92,246,0.24)] transition-all",
        selected && "ring-2 ring-[#a78bfa]"
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#a78bfa]">
          <Sparkles className="size-3" />
          Central Topic
        </span>
        {data.category && (
          <Badge
            variant="outline"
            className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[9px] uppercase text-[#c4b5fd]"
          >
            {data.category}
          </Badge>
        )}
      </div>

      <p className="line-clamp-2 text-sm font-semibold leading-snug text-white">
        {data.label}
      </p>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-zinc-400">
        <span>{data.child_count} branches</span>
        <span>•</span>
        <span>{data.idea_count} ideas</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-[#8b5cf6] !bg-[#1c1c1f]"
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
        "min-w-[170px] max-w-[220px] rounded-[4px] border border-cyan-500/45 bg-[#111318] px-3.5 py-2.5 shadow-md transition-all",
        selected && "border-cyan-400 ring-2 ring-cyan-400/50"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-cyan-400 !bg-[#111318]"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FolderTree className="size-3.5 shrink-0 text-cyan-400" />
          <span className="truncate text-xs font-semibold text-zinc-100">
            {data.label}
          </span>
        </div>
        <Badge
          variant="outline"
          className="h-4 shrink-0 rounded-[2px] border-cyan-500/35 bg-cyan-500/10 px-1.5 font-mono text-[10px] text-cyan-300"
        >
          {data.idea_count}
        </Badge>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-cyan-400 !bg-[#111318]"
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
        "w-[230px] rounded-[4px] border bg-[#141417] px-3 py-2.5 text-left shadow-sm transition-all hover:border-[#8b5cf6]/70",
        style.border,
        selected && "border-[#8b5cf6] ring-2 ring-[#8b5cf6]/50"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-[#8b5cf6] !bg-[#141417]"
      />

      <div className="mb-1 flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} />
          <span className="truncate text-xs font-medium text-foreground">
            {data.label}
          </span>
        </div>
        {data.priority !== null && (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-[2px] border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1 font-mono text-[9px] text-[#c4b5fd]">
            <Star className="size-2.5 fill-[#a78bfa] text-[#a78bfa]" />
            {data.priority}
          </span>
        )}
      </div>

      {data.description && (
        <p className="line-clamp-2 text-[11px] leading-snug text-zinc-400">
          {data.description}
        </p>
      )}

      <div className="mt-2 flex items-center justify-between gap-1">
        <Badge
          variant="outline"
          className={cn("h-4 rounded-[2px] px-1 text-[9px]", style.badge)}
        >
          {style.label}
        </Badge>

        {data.child_count > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-[#c4b5fd]">
            <GitBranch className="size-2.5" />
            {data.child_count}
          </span>
        ) : (
          <Lightbulb className="size-3 text-zinc-600" />
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-[#8b5cf6] !bg-[#141417]"
      />
    </div>
  );
});

export const mindMapNodeTypes: NodeTypes = {
  topicNode: TopicNodeComponent,
  branchNode: BranchNodeComponent,
  ideaNode: IdeaNodeComponent,
};
