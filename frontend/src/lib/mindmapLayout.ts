import type { Edge, Node } from "@xyflow/react";
import type { MindMapNodeData, MindMapResponse } from "@/types";

export type MindMapLayoutMode = "tree" | "radial";

export interface MindMapFlowData extends Record<string, unknown>, MindMapNodeData {}

export type MindMapFlowNode = Node<MindMapFlowData>;

const EDGE_COLORS = {
  "topic-branch": "#8b5cf6",
  "branch-idea": "#52525b",
  "idea-refinement": "#a78bfa",
} as const;

/**
 * Compute radial coordinates fanning outward from (0, 0) using subtree leaf spans
 * so branches and nested idea nodes remain cleanly separated across 360 degrees.
 */
function applyRadialPositions(
  nodes: MindMapFlowNode[],
  edges: Edge[]
): MindMapFlowNode[] {
  const rootNode = nodes.find((n) => n.data.kind === "topic");
  if (!rootNode) return nodes;

  const childrenBySource = new Map<string, string[]>();
  for (const edge of edges) {
    const existing = childrenBySource.get(edge.source) ?? [];
    existing.push(edge.target);
    childrenBySource.set(edge.source, existing);
  }

  const weightCache = new Map<string, number>();
  const getSubtreeWeight = (id: string, visited: Set<string>): number => {
    const cached = weightCache.get(id);
    if (cached !== undefined) return cached;
    if (visited.has(id)) return 1;
    const nextVisited = new Set(visited);
    nextVisited.add(id);

    const children = (childrenBySource.get(id) ?? []).filter(
      (cid) => !nextVisited.has(cid)
    );
    const weight =
      children.length === 0
        ? 1
        : children.reduce(
            (sum, cid) => sum + getSubtreeWeight(cid, nextVisited),
            0
          );
    weightCache.set(id, weight);
    return weight;
  };

  const positions = new Map<string, { x: number; y: number }>();
  positions.set(rootNode.id, { x: 0, y: 0 });

  const placeChildren = (
    parentId: string,
    depth: number,
    startAngle: number,
    endAngle: number,
    visited: Set<string>
  ) => {
    const children = (childrenBySource.get(parentId) ?? []).filter(
      (cid) => !visited.has(cid)
    );
    if (children.length === 0) return;

    const totalWeight = children.reduce(
      (sum, cid) => sum + getSubtreeWeight(cid, visited),
      0
    );
    const radius = depth === 1 ? 280 : 280 + (depth - 1) * 260;

    let cursor = startAngle;
    for (const childId of children) {
      const childWeight = getSubtreeWeight(childId, visited);
      const slice = ((endAngle - startAngle) * childWeight) / Math.max(totalWeight, 1);
      const midAngle = cursor + slice / 2;

      positions.set(childId, {
        x: Math.round(Math.cos(midAngle) * radius),
        y: Math.round(Math.sin(midAngle) * radius),
      });

      const nextVisited = new Set(visited);
      nextVisited.add(childId);
      placeChildren(childId, depth + 1, cursor, cursor + slice, nextVisited);
      cursor += slice;
    }
  };

  const rootVisited = new Set<string>([rootNode.id]);
  placeChildren(rootNode.id, 1, -Math.PI, Math.PI, rootVisited);

  return nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) ?? node.position,
  }));
}

export function buildFlowElements(
  mindmap: MindMapResponse,
  layoutMode: MindMapLayoutMode
): {
  nodes: MindMapFlowNode[];
  edges: Edge[];
} {
  const baseNodes: MindMapFlowNode[] = mindmap.nodes.map((item) => ({
    id: item.id,
    type: item.type,
    position: item.position,
    data: { ...item.data },
  }));

  const edges: Edge[] = mindmap.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    animated: edge.animated,
    type: "smoothstep",
    style: {
      stroke: EDGE_COLORS[edge.kind] ?? "#52525b",
      strokeWidth: edge.kind === "topic-branch" ? 2 : 1.5,
    },
  }));

  const nodes =
    layoutMode === "radial" ? applyRadialPositions(baseNodes, edges) : baseNodes;

  return { nodes, edges };
}
