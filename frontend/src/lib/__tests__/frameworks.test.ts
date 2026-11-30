import { afterEach, describe, expect, it, vi } from "vitest";
import { streamChatMessage, updateSession } from "@/lib/api";
import { FRAMEWORK_ITEMS, SCAMPER_STEPS, SIX_HATS } from "@/lib/constants";

describe("framework definitions", () => {
  it("defines 7 unique SCAMPER steps from S to R", () => {
    expect(SCAMPER_STEPS).toHaveLength(7);
    expect(SCAMPER_STEPS.map((step) => step.key)).toEqual([
      "S",
      "C",
      "A",
      "M",
      "P",
      "E",
      "R",
    ]);
  });

  it("defines 6 Thinking Hats with distinct ids and calibrated temperatures", () => {
    expect(SIX_HATS).toHaveLength(6);
    expect(SIX_HATS.map((hat) => hat.id)).toEqual([
      "white",
      "red",
      "black",
      "yellow",
      "green",
      "blue",
    ]);
    const blackHat = SIX_HATS.find((hat) => hat.id === "black");
    const greenHat = SIX_HATS.find((hat) => hat.id === "green");
    expect(blackHat?.temperature).toBe(0.5);
    expect(greenHat?.temperature).toBe(0.95);
  });

  it("exposes Freeform, SCAMPER, Six Thinking Hats, and Idea Shower modes", () => {
    expect(FRAMEWORK_ITEMS.map((item) => item.id)).toEqual([
      "freeform",
      "scamper",
      "sixhats",
      "shower",
    ]);
  });
});

describe("framework API serialization", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends framework and settings in updateSession", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "s1",
          title: "Session 1",
          framework: "sixhats",
          template_id: null,
          status: "active",
          model: "auto",
          settings: { hat: "black" },
          message_count: 0,
          created_at: "2026-11-30T00:00:00Z",
          updated_at: "2026-11-30T00:00:00Z",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const updated = await updateSession("s1", {
      framework: "sixhats",
      settings: { hat: "black" },
    });

    expect(updated.framework).toBe("sixhats");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toEqual({
      framework: "sixhats",
      settings: { hat: "black" },
    });
  });

  it("forwards framework, framework_step, mode, and optional temperature in streamChatMessage", async () => {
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
      framework: "scamper",
      frameworkStep: "R",
      mode: null,
      message: "Flip the pricing model",
      model: "auto",
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.framework).toBe("scamper");
    expect(body.framework_step).toBe("R");
    expect(body.mode).toBeNull();
    expect(body.temperature).toBeNull();
  });
});
