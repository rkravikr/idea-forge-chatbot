"use client";

import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  RotateCw,
} from "lucide-react";
import { DesktopDownloadButton } from "@/components/layout/DesktopDownloadButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type UpdateState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "up_to_date" }
  | { kind: "available"; update: Update }
  | { kind: "downloading"; version: string; progressPct: number | null }
  | { kind: "ready"; version: string }
  | { kind: "error"; message: string };

/**
 * In-app signed desktop updater section powered by tauri-plugin-updater.
 * Renders cleanly as informational status when running inside a regular web browser.
 */
export function AppUpdatesSection() {
  const desktopMode = isTauri();
  const [appVersion, setAppVersion] = useState<string>(
    desktopMode ? "0.1.0" : "Web"
  );
  const [state, setState] = useState<UpdateState>({ kind: "idle" });

  useEffect(() => {
    if (!desktopMode) return;
    getVersion()
      .then((ver) => setAppVersion(ver))
      .catch(() => {});
  }, [desktopMode]);

  async function handleCheckForUpdates() {
    if (!desktopMode) return;
    setState({ kind: "checking" });
    try {
      const update = await check();
      if (!update) {
        setState({ kind: "up_to_date" });
        return;
      }
      setState({ kind: "available", update });
    } catch (err) {
      setState({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Could not reach release update manifest.",
      });
    }
  }

  async function handleDownloadAndInstall() {
    if (state.kind !== "available") return;
    const { update } = state;
    const targetVersion = update.version;
    let totalBytes = 0;
    let downloadedBytes = 0;

    setState({ kind: "downloading", version: targetVersion, progressPct: 0 });
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          totalBytes = event.data.contentLength ?? 0;
        } else if (event.event === "Progress") {
          downloadedBytes += event.data.chunkLength;
          const pct =
            totalBytes > 0
              ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
              : null;
          setState({
            kind: "downloading",
            version: targetVersion,
            progressPct: pct,
          });
        } else if (event.event === "Finished") {
          setState({ kind: "ready", version: targetVersion });
        }
      });
      setState({ kind: "ready", version: targetVersion });
    } catch (err) {
      setState({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to download or verify update package.",
      });
    }
  }

  async function handleRelaunch() {
    await relaunch();
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">App Updates</h2>
          <p className="text-xs text-muted-foreground">
            {desktopMode
              ? "Signed desktop releases via GitHub Releases updater."
              : "Running in web browser — automatic updates apply on deployment."}
          </p>
        </div>

        <Badge
          variant="outline"
          className="rounded-full border-border bg-secondary/70 font-mono text-[10px] text-foreground"
        >
          {desktopMode ? `Desktop v${appVersion}` : "Web Edition"}
        </Badge>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card/55 px-4 py-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[13px] font-medium text-foreground">
              {state.kind === "available"
                ? `Update available: v${state.update.version}`
                : state.kind === "ready"
                  ? `v${state.version} installed — restart required`
                  : state.kind === "up_to_date"
                    ? "Spur is up to date"
                    : "Release Channel"}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {desktopMode
                ? state.kind === "available" && state.update.body
                  ? state.update.body
                  : "Downloads and cryptographically verifies packages before installing."
                : "Install the Spur Desktop shell to receive signed offline desktop updates."}
            </p>
          </div>

          {desktopMode ? (
            <div className="flex items-center gap-2">
              {state.kind === "available" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleDownloadAndInstall()}
                  className="h-8 rounded-md px-3 text-xs"
                >
                  <Download className="mr-1.5 size-3.5" />
                  Download &amp; Install
                </Button>
              ) : state.kind === "ready" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleRelaunch()}
                  className="h-8 rounded-md px-3 text-xs"
                >
                  <RotateCw className="mr-1.5 size-3.5" />
                  Restart Now
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    state.kind === "checking" || state.kind === "downloading"
                  }
                  onClick={() => void handleCheckForUpdates()}
                  className="h-8 rounded-md border-border bg-card px-3 text-xs hover:bg-secondary"
                >
                  {state.kind === "checking" || state.kind === "downloading" ? (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1.5 size-3.5" />
                  )}
                  {state.kind === "checking"
                    ? "Checking..."
                    : state.kind === "downloading"
                      ? "Downloading..."
                      : "Check for Updates"}
                </Button>
              )}
            </div>
          ) : (
            <DesktopDownloadButton variant="card" />
          )}
        </div>

        {state.kind === "downloading" && (
          <div className="space-y-1.5 pt-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${state.progressPct ?? 45}%` }}
              />
            </div>
            <p className="font-mono text-[10px] text-muted-foreground">
              {state.progressPct !== null
                ? `Downloading package (${state.progressPct}%)...`
                : "Downloading update package..."}
            </p>
          </div>
        )}

        {state.kind === "up_to_date" && (
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span>You are running the latest version (v{appVersion}).</span>
          </div>
        )}

        {state.kind === "error" && (
          <div
            role="alert"
            className="flex items-start gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[11px] text-red-600 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
            <span>{state.message}</span>
          </div>
        )}
      </div>
    </section>
  );
}
