import { afterEach, describe, expect, it, vi } from "vitest";
import { clusterMindMapWithAi, getSessionMindMap } from "@/lib/api";
import { buildFlowElements } from "@/lib/mindmapLayout";
import type { MindMapResponse } from "@/types";

describe("mindmap API and layout helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleMindMap: MindMapResponse = {
    session_id: "11111111-1111-1111-1111-111111111111",
    topic: "Sustainable Fashion",
    framework: "scamper",
    total_ideas: 3,
    method: "structured",
    model: null,
    branches: [
      {
        id: "branch-1",
        label: "Materials",
        ideas: [],
      },
    ],
    nodes: [
      {
        id: "topic-root",
        type: "topicNode",
        position: { x: 0, y: 0 },
        data: {
          kind: "topic",
          label: "Sustainable Fashion",
          description: null,
          category: "scamper",
          status: null,
          priority: null,
          tags: [],
          idea_id: null,
          parent_idea_id: null,
          child_count: 1,
          idea_count: 3,
        },
      },
      {
        id: "branch-1",
        type: "branchNode",
        position: { x: 310, y: 0 },
        data: {
          kind: "branch",
          label: "Materials",
          description: null,
          category: "Materials",
          status: null,
          priority: null,
          tags: [],
          idea_id: null,
          parent_idea_id: null,
          child_count: 2,
          idea_count: 3,
        },
      },
      {
        id: "idea-1",
        type: "ideaNode",
        position: { x: 620, y: -56 },
        data: {
          kind: "idea",
          label: "Mushroom Leather",
          description: "Mycelium hides",
          category: "Materials",
          status: "raw",
          priority: 5,
          tags: ["bio"],
          idea_id: "i1",
          parent_idea_id: null,
          child_count: 1,
          idea_count: 0,
        },
      },
      {
        id: "idea-2",
        type: "ideaNode",
        position: { x: 930, y: -56 },
        data: {
          kind: "idea",
          label: "Waterproof Mycelium Coat",
          description: "Refined outerwear",
          category: "Materials",
          status: "refined",
          priority: 5,
          tags: ["expand"],
          idea_id: "i2",
          parent_idea_id: "i1",
          child_count: 0,
          idea_count: 0,
        },
      },
    ],
    edges: [
      {
        id: "e-topic-b1",
        source: "topic-root",
        target: "branch-1",
        kind: "topic-branch",
        animated: false,
      },
      {
        id: "e-b1-i1",
        source: "branch-1",
        target: "idea-1",
        kind: "branch-idea",
        animated: false,
      },
      {
        id: "e-i1-i2",
        source: "idea-1",
        target: "idea-2",
        kind: "idea-refinement",
        animated: true,
      },
    ],
  };

  it("fetches mindmap with optional include_archived flag and AI clustering", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleMindMap), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...sampleMindMap,
            method: "ai",
            model: "google/gemma-4-31b-it:free",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    const res = await getSessionMindMap(sampleMindMap.session_id, true);
    expect(res.total_ideas).toBe(3);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/api/sessions/${sampleMindMap.session_id}/mindmap?include_archived=true`
    );

    const aiRes = await clusterMindMapWithAi(sampleMindMap.session_id, {
      model: "auto",
    });
    expect(aiRes.method).toBe("ai");
    expect(aiRes.model).toBe("google/gemma-4-31b-it:free");
  });

  it("builds React Flow elements for both tree and radial layouts", () => {
    const tree = buildFlowElements(sampleMindMap, "tree");
    expect(tree.nodes).toHaveLength(4);
    expect(tree.edges[2]?.animated).toBe(true);
    expect(tree.nodes[0]?.position).toEqual({ x: 0, y: 0 });
    expect(tree.nodes[3]?.position.x).toBe(930);

    const radial = buildFlowElements(sampleMindMap, "radial");
    expect(radial.nodes[0]?.position).toEqual({ x: 0, y: 0 });
    const branchPos = radial.nodes[1]?.position ?? { x: 0, y: 0 };
    const dist = Math.hypot(branchPos.x, branchPos.y);
    expect(dist).toBeGreaterThanOrEqual(275);
    expect(dist).toBeLessThanOrEqual(285);
  });
});
