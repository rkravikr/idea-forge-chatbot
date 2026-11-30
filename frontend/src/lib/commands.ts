import type { BrainstormSession } from "@/types";

export interface PaletteCommand {
  id: string;
  group: "Actions" | "Switch View" | "Sessions";
  label: string;
  subtitle?: string;
  keywords?: string;
  action:
    | { type: "navigate"; href: string }
    | { type: "new-session"; framework: "freeform" | "scamper" | "sixhats" | "shower" }
    | { type: "open-templates" };
}

export function buildCommandItems(params: {
  sessions: BrainstormSession[];
  activeSessionId?: string | null;
}): PaletteCommand[] {
  const items: PaletteCommand[] = [
    {
      id: "new-freeform",
      group: "Actions",
      label: "New Freeform Brainstorm",
      subtitle: "Open a blank free-only AI brainstorm chat",
      keywords: "chat create brainstorm",
      action: { type: "navigate", href: "/chat" },
    },
    {
      id: "new-scamper",
      group: "Actions",
      label: "Start SCAMPER Session",
      subtitle: "7-step Substitute -> Reverse ideation lens",
      keywords: "framework scamper steps",
      action: { type: "new-session", framework: "scamper" },
    },
    {
      id: "new-sixhats",
      group: "Actions",
      label: "Start Six Thinking Hats Session",
      subtitle: "Parallel perspectives across 6 color hats",
      keywords: "framework hats perspectives",
      action: { type: "new-session", framework: "sixhats" },
    },
    {
      id: "new-shower",
      group: "Actions",
      label: "Start Idea Shower",
      subtitle: "High-temperature rapid burst ideation (Temp 1.0)",
      keywords: "rapid shower burst creative",
      action: { type: "new-session", framework: "shower" },
    },
    {
      id: "browse-templates",
      group: "Actions",
      label: "Browse Brainstorm Templates",
      subtitle: "Launch from 7 presets or create a custom template",
      keywords: "template preset startup product",
      action: { type: "open-templates" },
    },
    {
      id: "open-settings",
      group: "Actions",
      label: "Open Workspace Settings",
      subtitle: "Account profile, connectivity, and verified free models",
      keywords: "settings profile models api",
      action: { type: "navigate", href: "/settings" },
    },
  ];

  if (params.activeSessionId) {
    const safeId = encodeURIComponent(params.activeSessionId);
    items.push(
      {
        id: "view-chat",
        group: "Switch View",
        label: "Switch to Chat View",
        subtitle: "Conversation & streaming brainstorm",
        keywords: "chat conversation",
        action: { type: "navigate", href: `/chat/${safeId}` },
      },
      {
        id: "view-ideas",
        group: "Switch View",
        label: "Switch to Idea Board",
        subtitle: "Kanban cards, ratings & refinements",
        keywords: "ideas cards board expand combine challenge",
        action: { type: "navigate", href: `/ideas/${safeId}` },
      },
      {
        id: "view-mindmap",
        group: "Switch View",
        label: "Switch to Mind Map Canvas",
        subtitle: "Interactive React Flow graph & radial layout",
        keywords: "mindmap graph tree radial nodes",
        action: { type: "navigate", href: `/mindmap/${safeId}` },
      }
    );
  }

  for (const sess of params.sessions.slice(0, 12)) {
    const statusLabel = sess.status === "archived" ? "Archived" : sess.framework;
    items.push({
      id: `session-${sess.id}`,
      group: "Sessions",
      label: sess.title,
      subtitle: `${statusLabel} · ${sess.idea_count ?? 0} ideas`,
      keywords: `${sess.title} ${sess.framework} ${sess.status}`,
      action: { type: "navigate", href: `/chat/${encodeURIComponent(sess.id)}` },
    });
  }

  return items;
}

export function filterCommandItems(
  items: PaletteCommand[],
  query: string
): PaletteCommand[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return items;
  return items.filter((item) => {
    const haystack = [item.label, item.subtitle ?? "", item.keywords ?? "", item.group]
      .join(" ")
      .toLowerCase();
    return haystack.includes(cleaned);
  });
}
