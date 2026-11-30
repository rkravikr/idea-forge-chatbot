import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createIdea,
  deleteIdea,
  extractSessionIdeas,
  listSessionIdeas,
  updateIdea,
} from "@/lib/api";

describe("ideas API helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleIdea = {
    id: "44444444-4444-4444-4444-444444444444",
    session_id: "11111111-1111-1111-1111-111111111111",
    message_id: null,
    title: "Modular Cups",
    description: "Deposit-backed reusable stainless cups.",
    category: "Hardware",
    tags: ["circular", "b2c"],
    priority: 4,
    status: "raw" as const,
    parent_idea_id: null,
    created_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
  };

  it("lists session ideas with optional query filters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ideas: [sampleIdea], total: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await listSessionIdeas(sampleIdea.session_id, {
      status: "raw",
      category: "Hardware",
      q: "cups",
    });

    expect(res.total).toBe(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/api/sessions/${sampleIdea.session_id}/ideas?status=raw&category=Hardware&q=cups`
    );
  });

  it("creates, updates, and deletes an idea card", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleIdea), {
          status: 201,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ ...sampleIdea, status: "refined", priority: 5 }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Idea deleted" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const created = await createIdea(sampleIdea.session_id, {
      title: sampleIdea.title,
      priority: 4,
    });
    expect(created.id).toBe(sampleIdea.id);

    const updated = await updateIdea(sampleIdea.id, {
      status: "refined",
      priority: 5,
    });
    expect(updated.status).toBe("refined");
    expect(updated.priority).toBe(5);

    const deleted = await deleteIdea(sampleIdea.id);
    expect(deleted.detail).toBe("Idea deleted");
  });

  it("calls the extraction endpoint with optional message_id and model", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          extracted: [sampleIdea],
          created_count: 1,
          skipped_duplicates: 0,
          method: "ai",
          model: "google/gemma-4-31b-it:free",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await extractSessionIdeas(sampleIdea.session_id, {
      message_id: "msg-1",
      model: "auto",
    });

    expect(res.created_count).toBe(1);
    expect(res.method).toBe("ai");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toEqual({ message_id: "msg-1", model: "auto" });
  });
});
