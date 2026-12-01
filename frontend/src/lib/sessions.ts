import type { BrainstormSession } from "@/types";

/**
 * Determine whether a brainstorming session is pinned via its JSON settings.
 */
export function isSessionPinned(session: BrainstormSession): boolean {
  return Boolean(session.settings && session.settings.pinned === true);
}

/**
 * Keep pinned sessions ahead of regular sessions while sorting each group
 * newest-first by updated_at timestamp.
 */
export function sortSessionsWithPinned(
  items: BrainstormSession[]
): BrainstormSession[] {
  return [...items].sort((a, b) => {
    const pinDiff = (isSessionPinned(a) ? 0 : 1) - (isSessionPinned(b) ? 0 : 1);
    if (pinDiff !== 0) {
      return pinDiff;
    }
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });
}
