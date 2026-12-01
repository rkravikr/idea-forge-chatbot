"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Layers,
  Lightbulb,
  MessageSquare,
  Network,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import {
  buildCommandItems,
  filterCommandItems,
  type PaletteCommand,
} from "@/lib/commands";
import { cn } from "@/lib/utils";

const UUID_REGEX =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function CommandIcon({ item }: { item: PaletteCommand }) {
  if (item.action.type === "open-templates") {
    return <Layers className="size-3.5 text-[var(--editorial-accent)]" />;
  }
  if (item.action.type === "new-session") {
    return <Compass className="size-3.5 text-[var(--editorial-accent)]" />;
  }
  if (item.action.href.startsWith("/ideas/")) {
    return <Lightbulb className="size-3.5 text-emerald-600 dark:text-emerald-400" />;
  }
  if (item.action.href.startsWith("/mindmap/")) {
    return <Network className="size-3.5 text-sky-600 dark:text-sky-400" />;
  }
  if (item.action.href === "/settings") {
    return <Settings className="size-3.5 text-muted-foreground" />;
  }
  if (item.action.href === "/chat") {
    return <Plus className="size-3.5 text-[var(--editorial-accent)]" />;
  }
  return <MessageSquare className="size-3.5 text-muted-foreground" />;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { sessions, createSession } = useSession();
  const { selectedModel } = useModels();
  const { setPickerOpen } = useTemplates();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLaunching, setIsLaunching] = useState(false);

  const activeSessionId = useMemo(() => {
    const match = UUID_REGEX.exec(pathname);
    return match ? match[0] : null;
  }, [pathname]);

  const allItems = useMemo(
    () => buildCommandItems({ sessions, activeSessionId }),
    [activeSessionId, sessions]
  );

  const filtered = useMemo(
    () => filterCommandItems(allItems, query),
    [allItems, query]
  );

  const safeSelectedIndex =
    filtered.length === 0 ? 0 : Math.min(selectedIndex, filtered.length - 1);

  async function executeItem(item: PaletteCommand) {
    if (isLaunching) return;
    const action = item.action;
    if (action.type === "navigate") {
      onOpenChange(false);
      router.push(action.href);
      return;
    }
    if (action.type === "open-templates") {
      onOpenChange(false);
      setPickerOpen(true);
      return;
    }

    setIsLaunching(true);
    try {
      const created =
        action.framework === "shower"
          ? await createSession({
              title: "Idea Shower Session",
              framework: "freeform",
              model: selectedModel,
              settings: { mode: "shower", temperature: 1.0 },
            })
          : await createSession({
              title:
                action.framework === "scamper"
                  ? "SCAMPER Brainstorm"
                  : action.framework === "sixhats"
                    ? "Six Thinking Hats"
                    : "Freeform Brainstorm",
              framework: action.framework,
              model: selectedModel,
              settings:
                action.framework === "scamper"
                  ? { scamper_step: "S" }
                  : action.framework === "sixhats"
                    ? { hat: "white" }
                    : {},
            });
      onOpenChange(false);
      router.push(`/chat/${created.id}`);
    } catch {
      onOpenChange(false);
      router.push("/chat");
    } finally {
      setIsLaunching(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev + 1) % filtered.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0
          ? (prev - 1 + filtered.length) % filtered.length
          : 0
      );
    } else if (e.key === "Enter" && filtered[safeSelectedIndex]) {
      e.preventDefault();
      void executeItem(filtered[safeSelectedIndex]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setQuery("");
          setSelectedIndex(0);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 text-foreground sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
          <DialogDescription>
            Jump between brainstorm sessions, views, templates, and frameworks.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5 pr-11">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to session, switch view, or start a framework..."
            aria-label="Command palette search"
            className="h-7 border-0 bg-transparent dark:bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
          />
          <kbd className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <ScrollArea className="max-h-80 p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching sessions or actions found.
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, idx) => {
                const active = idx === safeSelectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isLaunching}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => void executeItem(item)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
                      active
                        ? "border-[var(--editorial-accent-border)] bg-secondary text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CommandIcon item={item} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-foreground">
                          {item.label}
                        </div>
                        {item.subtitle && (
                          <div className="truncate text-[11px] text-muted-foreground">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {item.group}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
