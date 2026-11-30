import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, refineIdeas } from "@/lib/api";

describe("refineIdeas API helper", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleRefined = {
    id: "55555555-5555-5555-5555-555555555555",
    session_id: "11111111-1111-1111-1111-111111111111",
    message_id: "99999999-9999-9999-9999-999999999999",
    title: "Expanded Pilot Plan",
    description: "Structured execution plan with 10 local partners.",
    category: "Operations",
    tags: ["expand", "pilot"],
    priority: 5,
    status: "refined" as const,
    parent_idea_id: "44444444-4444-4444-4444-444444444444",
    created_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
  };

  it("posts refinement actions and returns linked child idea", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          action: "expand",
          session_id: sampleRefined.session_id,
          model: "google/gemma-4-31b-it:free",
          fallback_used: false,
          analysis: "### Execution Roadmap\nPartner with neighborhood bakeries.",
          message_id: sampleRefined.message_id,
          refined_idea: sampleRefined,
          parent_idea_ids: [sampleRefined.parent_idea_id],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await refineIdeas({
      action: "expand",
      idea_ids: [sampleRefined.parent_idea_id],
      instructions: "Keep launch budget under $5k",
      model: "auto",
      create_child_card: true,
    });

    expect(res.action).toBe("expand");
    expect(res.refined_idea?.parent_idea_id).toBe(sampleRefined.parent_idea_id);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://localhost:3001/api/chat/refine"
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toEqual({
      action: "expand",
      idea_ids: [sampleRefined.parent_idea_id],
      instructions: "Keep launch budget under $5k",
      model: "auto",
      create_child_card: true,
    });
  });

  it("supports combine payloads with multiple idea IDs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          action: "combine",
          session_id: sampleRefined.session_id,
          model: "nvidia/nemotron-3-ultra-550b-a55b:free",
          fallback_used: false,
          analysis: "### Hybrid Synergy",
          message_id: sampleRefined.message_id,
          refined_idea: null,
          parent_idea_ids: ["idea-1", "idea-2"],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await refineIdeas({
      action: "combine",
      idea_ids: ["idea-1", "idea-2"],
      create_child_card: false,
    });

    expect(res.parent_idea_ids).toEqual(["idea-1", "idea-2"]);
    expect(res.refined_idea).toBeNull();
  });

  it("raises ApiError when backend blocks paid models or invalid combine input", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ detail: "Combine requires at least 2 distinct ideas." }),
          { status: 400, headers: { "content-type": "application/json" } }
        )
      )
    );

    await expect(
      refineIdeas({ action: "combine", idea_ids: ["idea-1"] })
    ).rejects.toThrow(ApiError);
  });
});
