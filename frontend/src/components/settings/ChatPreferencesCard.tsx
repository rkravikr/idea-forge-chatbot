"use client";

import { useModels } from "@/hooks/useModels";
import { cn } from "@/lib/utils";

interface ToggleSwitchPillProps {
  enabled: boolean;
  onLabel: string;
  offLabel: string;
}

function ToggleSwitchPill({ enabled, onLabel, offLabel }: ToggleSwitchPillProps) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors",
        enabled
          ? "border-foreground/25 bg-foreground text-background"
          : "border-border bg-secondary text-muted-foreground"
      )}
    >
      {enabled ? onLabel : offLabel}
    </span>
  );
}

/**
 * Clean toggle rows controlling automatic idea extraction and response model badges.
 */
export function ChatPreferencesCard() {
  const {
    autoExtract,
    setAutoExtract,
    showModelDetails,
    setShowModelDetails,
  } = useModels();

  return (
    <section className="space-y-3">
      <div className="space-y-0.5">
        <h2 className="text-sm font-semibold text-foreground">Chat Behavior</h2>
        <p className="text-xs text-muted-foreground">
          Control how ideas are extracted and which reply metadata is displayed.
        </p>
      </div>

      <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55">
        <button
          type="button"
          onClick={() => setAutoExtract(!autoExtract)}
          aria-pressed={autoExtract}
          className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors first:rounded-t-xl hover:bg-secondary/40"
        >
          <div className="space-y-0.5">
            <h3 className="text-[13px] font-medium text-foreground">
              Auto-extract Ideas from Chat
            </h3>
            <p className="text-xs text-muted-foreground">
              Automatically extract discrete ideas onto the session Idea Board after each reply.
            </p>
          </div>
          <ToggleSwitchPill enabled={autoExtract} onLabel="On" offLabel="Off" />
        </button>

        <button
          type="button"
          onClick={() => setShowModelDetails(!showModelDetails)}
          aria-pressed={showModelDetails}
          className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors last:rounded-b-xl hover:bg-secondary/40"
        >
          <div className="space-y-0.5">
            <h3 className="text-[13px] font-medium text-foreground">
              Show Model Badges on Messages
            </h3>
            <p className="text-xs text-muted-foreground">
              Display the OpenRouter model identifier next to assistant replies.
            </p>
          </div>
          <ToggleSwitchPill
            enabled={showModelDetails}
            onLabel="Visible"
            offLabel="Hidden"
          />
        </button>
      </div>
    </section>
  );
}
