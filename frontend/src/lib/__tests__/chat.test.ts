import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSseChunkBuffer, streamChatMessage } from "@/lib/api";
import { CURATED_FREE_MODELS } from "@/lib/constants";

describe("CURATED_FREE_MODELS", () => {
  it("contains only auto, openrouter/free, or :free model identifiers", () => {
    for (const model of CURATED_FREE_MODELS) {
      const valid =
        model.id === "auto" ||
        model.id === "openrouter/free" ||
        model.id.endsWith(":free");
      expect(valid).toBe(true);
      expect(model.is_free_verified).toBe(true);
    }
  });
});

describe("parseSseChunkBuffer", () => {
  it("parses complete events and retains incomplete trailing buffers", () => {
    const first = parseSseChunkBuffer(
      'event: meta\ndata: {"session_id":"s1","model":"google/gemma-4-31b-it:free","fallback_used":false}\n\n' +
        'event: token\ndata: {"content":"Hel'
    );

    expect(first.events).toHaveLength(1);
    expect(first.events[0]?.event).toBe("meta");
    expect(first.remainder).toBe('event: token\ndata: {"content":"Hel');

    const second = parseSseChunkBuffer(`${first.remainder}lo"}\n\n`);
    expect(second.events).toHaveLength(1);
    expect(second.events[0]).toEqual({
      event: "token",
      data: { content: "Hello" },
    });
    expect(second.remainder).toBe("");
  });
});

describe("streamChatMessage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("streams SSE chunks across ReadableStream boundaries", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'event: meta\ndata: {"session_id":"abc","user_message_id":"u1","model":"google/gemma-4-31b-it:free","fallback_used":false}\n\n'
          )
        );
        controller.enqueue(encoder.encode('event: token\ndata: {"content":"Idea 1"}\n\n'));
        controller.enqueue(
          encoder.encode(
            'event: done\ndata: {"session_id":"abc","user_message_id":"u1","assistant_message_id":"a1","model":"google/gemma-4-31b-it:free","fallback_used":false}\n\n'
          )
        );
        controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        })
      )
    );

    const tokens: string[] = [];
    let resolvedSession = "";
    let completedAssistant = "";

    await streamChatMessage({
      message: "Test brainstorm",
      model: "auto",
      onMeta: (meta) => {
        resolvedSession = meta.session_id;
      },
      onToken: (token) => {
        tokens.push(token);
      },
      onDone: (done) => {
        completedAssistant = done.assistant_message_id;
      },
    });

    expect(resolvedSession).toBe("abc");
    expect(tokens.join("")).toBe("Idea 1");
    expect(completedAssistant).toBe("a1");
  });

  it("throws ApiError on SSE error events", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('event: error\ndata: {"detail":"Upstream rate limit"}\n\n')
        );
        controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        })
      )
    );

    await expect(
      streamChatMessage({ message: "Test", model: "auto" })
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "Upstream rate limit",
    });
  });
});
