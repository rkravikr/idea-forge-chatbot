import { describe, expect, it } from "vitest";
import { buildCommandItems, filterCommandItems } from "@/lib/commands";
import type { BrainstormSession } from "@/types";

describe("CommandPalette command builder and filtering", () => {
  const sampleSessions: BrainstormSession[] = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      user_id: "u1",
      title: "Circular Packaging Lab",
      framework: "scamper",
      template_id: null,
      status: "active",
      model: "auto",
      settings: {},
      idea_count: 4,
      message_count: 6,
      created_at: "2026-11-30T00:00:00Z",
      updated_at: "2026-11-30T00:00:00Z",
    },
  ];

  it("includes switch-view commands when viewing an active session", () => {
    const items = buildCommandItems({
      sessions: sampleSessions,
      activeSessionId: sampleSessions[0].id,
    });
    const labels = items.map((i) => i.label);
    expect(labels).toContain("Switch to Idea Board");
    expect(labels).toContain("Switch to Mind Map Canvas");
    expect(labels).toContain("Circular Packaging Lab");
  });

  it("omits session switch-view actions when outside a session route", () => {
    const items = buildCommandItems({
      sessions: sampleSessions,
      activeSessionId: null,
    });
    expect(items.some((i) => i.group === "Switch View")).toBe(false);
  });

  it("filters commands case-insensitively across titles and keywords", () => {
    const items = buildCommandItems({
      sessions: sampleSessions,
      activeSessionId: sampleSessions[0].id,
    });
    const matched = filterCommandItems(items, "packaging");
    expect(matched).toHaveLength(1);
    expect(matched[0]?.id).toBe(`session-${sampleSessions[0].id}`);

    const radialMatches = filterCommandItems(items, "radial");
    expect(radialMatches.some((m) => m.id === "view-mindmap")).toBe(true);
  });
});
