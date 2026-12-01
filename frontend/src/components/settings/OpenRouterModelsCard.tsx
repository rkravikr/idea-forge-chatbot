"use client";

import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { Check, KeyRound, Loader2, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { ModelSelector } from "@/components/layout/ModelSelector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useModels } from "@/hooks/useModels";
import {
  getLocalOpenRouterKey,
  getOpenRouterKeyStatus,
  maskOpenRouterKey,
  saveOpenRouterKey,
  setLocalOpenRouterKey,
  type OpenRouterKeyStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Unified Model Selection section combining Default Model picker, local-only
 * OpenRouter API key entry (browser storage on Web / AppData on Desktop),
 * and the verified $0 OpenRouter free pool list.
 */
export function OpenRouterModelsCard() {
  const desktopMode = isTauri();
  const {
    models,
    selectedModel,
    setSelectedModel,
    status,
    isLoading,
    refreshModels,
  } = useModels();

  const [keyInput, setKeyInput] = useState("");
  const [keyStatus, setKeyStatus] = useState<OpenRouterKeyStatus | null>(() => {
    const localKey = getLocalOpenRouterKey();
    return localKey
      ? { configured: true, masked_key: maskOpenRouterKey(localKey) }
      : { configured: false, masked_key: null };
  });
  const [savingKey, setSavingKey] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!desktopMode) return;
    getOpenRouterKeyStatus()
      .then((res) => setKeyStatus(res))
      .catch(() => {});
  }, [desktopMode]);

  async function handleSaveKey(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) return;
    setSavingKey(true);
    setKeyFeedback(null);
    try {
      setLocalOpenRouterKey(cleaned);
      if (desktopMode) {
        const updated = await saveOpenRouterKey(cleaned);
        setKeyStatus(updated);
      } else {
        setKeyStatus({
          configured: true,
          masked_key: maskOpenRouterKey(cleaned),
        });
      }
      setKeyInput("");
      setKeyFeedback("OpenRouter API key saved locally on this computer.");
      void refreshModels();
    } catch (err) {
      setKeyFeedback(
        err instanceof Error ? err.message : "Could not save API key."
      );
    } finally {
      setSavingKey(false);
    }
  }

  async function handleClearKey() {
    setSavingKey(true);
    setKeyFeedback(null);
    try {
      setLocalOpenRouterKey("");
      if (desktopMode) {
        const updated = await saveOpenRouterKey("");
        setKeyStatus(updated);
      } else {
        setKeyStatus({ configured: false, masked_key: null });
      }
      setKeyInput("");
      setKeyFeedback("Local OpenRouter API key removed from this computer.");
      void refreshModels();
    } catch (err) {
      setKeyFeedback(
        err instanceof Error ? err.message : "Could not clear API key."
      );
    } finally {
      setSavingKey(false);
    }
  }

  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Default Model
          </h2>
          <p className="text-xs text-muted-foreground">
            Applied to new conversations, idea extraction, and refinements.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/55 px-4 py-3.5">
          <div className="space-y-0.5">
            <h3 className="text-[13px] font-medium text-foreground">
              Active Brainstorming Model
            </h3>
            <p className="text-xs text-muted-foreground">
              Automatically falls back across top free providers if rate-limited.
            </p>
          </div>
          <ModelSelector />
        </div>
      </section>

      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            OpenRouter API Key
          </h2>
          <p className="text-xs text-muted-foreground">
            {desktopMode
              ? "Stored only on your computer in your OS Keychain — never saved to any remote server."
              : "Stored only on your computer in browser storage — never saved to any account database."}
          </p>
        </div>

        <form
          onSubmit={(e) => void handleSaveKey(e)}
          className="space-y-3 rounded-xl border border-border bg-card/55 px-4 py-3.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="size-3.5 text-muted-foreground" />
              <span className="font-medium text-foreground">
                {keyStatus?.configured && keyStatus.masked_key
                  ? `Active local key: ${keyStatus.masked_key}`
                  : "No local OpenRouter API key saved"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="password"
                value={keyInput}
                disabled={savingKey}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="sk-or-v1-..."
                aria-label="OpenRouter API Key"
                className="h-8 w-56 rounded-md border-border bg-background px-2.5 font-mono text-xs"
              />
              <Button
                type="submit"
                size="sm"
                disabled={savingKey || !keyInput.trim()}
                className="h-8 rounded-md px-3 text-xs"
              >
                {savingKey ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : null}
                Save Key
              </Button>
              {keyStatus?.configured && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingKey}
                  onClick={() => void handleClearKey()}
                  title="Remove local API key from this computer"
                  className="h-8 rounded-md border-border px-2.5 text-xs text-muted-foreground hover:text-red-500"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            <strong className="font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Privacy:
            </strong>{" "}
            Your key stays secret on your own machine (OS Keychain on Desktop /
            browser storage on Web) and is never stored on any server. Note: free
            third-party OpenRouter endpoints may retain prompts per provider policy.
          </p>

          {keyFeedback && (
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
              {keyFeedback}
            </p>
          )}
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Verified OpenRouter Free Pool
            </h2>
            <p className="text-xs text-muted-foreground">
              {status
                ? `${status.detail} Click any model below to set it as active.`
                : "Strict $0/$0 free-only enforcement active."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="h-6 gap-1 rounded-full border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              <ShieldCheck className="size-3" />
              Free-Only
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void refreshModels()}
              className="h-7 rounded-md border-border bg-card px-2.5 text-xs"
            >
              <RefreshCw
                className={`mr-1.5 size-3 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>

        <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55">
          {models.map((model) => {
            const isSelected = selectedModel === model.id;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedModel(model.id)}
                className={cn(
                  "flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left text-xs transition-colors first:rounded-t-xl last:rounded-b-xl",
                  isSelected
                    ? "bg-secondary/75"
                    : "hover:bg-secondary/35"
                )}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <span>{model.name}</span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary-foreground">
                        <Check className="size-2.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {model.summary}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <code className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                    {model.id}
                  </code>
                  <Badge
                    variant="outline"
                    className="h-5 rounded-full border-emerald-500/35 bg-emerald-500/10 px-2 text-[10px] text-emerald-700 dark:text-emerald-300"
                  >
                    $0
                  </Badge>
                  <Badge
                    variant="outline"
                    className="h-5 rounded-full border-border bg-secondary px-2 text-[10px] text-muted-foreground"
                  >
                    {model.tier}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
