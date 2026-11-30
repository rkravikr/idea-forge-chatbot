import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  streamChatMessage,
} from "@/lib/api";

describe("templates API helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleTemplate = {
    id: "33333333-3333-3333-3333-333333333333",
    name: "Product Ideas",
    description: "Product concepts",
    category: "product",
    system_prompt: "Focus on user friction.",
    steps: [{ step: 1, title: "Friction", prompt: "List top pain points." }],
    is_built_in: true,
    created_at: "2026-11-30T00:00:00Z",
  };

  it("lists templates with optional category filter", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ templates: [sampleTemplate], total: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await listTemplates("product");
    expect(res.total).toBe(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://localhost:3001/api/templates?category=product"
    );
  });

  it("creates and deletes custom templates", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...sampleTemplate, is_built_in: false }), {
          status: 201,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Template deleted" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const created = await createTemplate({
      name: "Custom",
      system_prompt: "Prompt",
    });
    expect(created.is_built_in).toBe(false);

    const deleted = await deleteTemplate(sampleTemplate.id);
    expect(deleted.detail).toBe("Template deleted");
  });

  it("passes template_id and template_step in streamChatMessage", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'event: done\ndata: {"session_id":"s1","user_message_id":"u1","assistant_message_id":"a1","model":"google/gemma-4-31b-it:free","fallback_used":false}\n\n'
          )
        );
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await streamChatMessage({
      sessionId: "s1",
      templateId: sampleTemplate.id,
      templateStep: 2,
      message: "Run step 2",
      model: "auto",
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.template_id).toBe(sampleTemplate.id);
    expect(body.template_step).toBe(2);
  });
});
