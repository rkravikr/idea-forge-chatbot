import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  updateSession,
} from "@/lib/api";
import { isSessionPinned, sortSessionsWithPinned } from "@/lib/sessions";
import type { BrainstormSession } from "@/types";

describe("session CRUD API helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleSession = {
    id: "22222222-2222-2222-2222-222222222222",
    user_id: "11111111-1111-1111-1111-111111111111",
    title: "Solar Microgrid",
    framework: "freeform",
    template_id: null,
    status: "active",
    model: "auto",
    settings: {},
    message_count: 2,
    idea_count: 0,
    created_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
  };

  it("builds listSessions query parameters cleanly", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ sessions: [sampleSession], total: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const list = await listSessions({ status: "archived", q: "solar" });
    expect(list.total).toBe(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/api/sessions?status=archived&q=solar");
    expect(init.credentials).toBe("include");
  });

  it("supports create, get, update, and delete session helpers", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleSession), {
          status: 201,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleSession), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...sampleSession, title: "Renamed" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Session deleted" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const created = await createSession({ title: "Solar Microgrid", model: "auto" });
    expect(created.id).toBe(sampleSession.id);

    const fetched = await getSession(sampleSession.id);
    expect(fetched.title).toBe("Solar Microgrid");

    const updated = await updateSession(sampleSession.id, { title: "Renamed" });
    expect(updated.title).toBe("Renamed");

    const deleted = await deleteSession(sampleSession.id);
    expect(deleted.detail).toBe("Session deleted");

    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe("GET");
    expect(fetchMock.mock.calls[2]?.[1]?.method).toBe("PATCH");
    expect(fetchMock.mock.calls[3]?.[1]?.method).toBe("DELETE");
  });

  it("identifies and sorts pinned sessions ahead of unpinned sessions", () => {
    const olderPinned = {
      ...sampleSession,
      id: "older-pinned",
      settings: { pinned: true },
      updated_at: "2026-11-29T00:00:00Z",
    } as BrainstormSession;
    const newerRegular = {
      ...sampleSession,
      id: "newer-regular",
      settings: {},
      updated_at: "2026-11-30T12:00:00Z",
    } as BrainstormSession;
    const newerPinned = {
      ...sampleSession,
      id: "newer-pinned",
      settings: { pinned: true },
      updated_at: "2026-11-30T08:00:00Z",
    } as BrainstormSession;

    expect(isSessionPinned(olderPinned)).toBe(true);
    expect(isSessionPinned(newerRegular)).toBe(false);

    const sorted = sortSessionsWithPinned([
      newerRegular,
      olderPinned,
      newerPinned,
    ]);
    expect(sorted.map((s) => s.id)).toEqual([
      "newer-pinned",
      "older-pinned",
      "newer-regular",
    ]);
  });
});
