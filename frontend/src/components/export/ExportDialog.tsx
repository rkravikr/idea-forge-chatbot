"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  FileType,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ApiError,
  downloadSessionExport,
  fetchExportPreviewMarkdown,
  type ExportFormat,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  label: string;
  extension: string;
  description: string;
  icon: typeof FileText;
}> = [
  {
    id: "markdown",
    label: "Markdown",
    extension: ".md",
    description: "Formatted headings, grouped ideas & transcript",
    icon: FileText,
  },
  {
    id: "pdf",
    label: "PDF Document",
    extension: ".pdf",
    description: "Clean printable report ready to share",
    icon: FileType,
  },
  {
    id: "json",
    label: "Structured JSON",
    extension: ".json",
    description: "Machine-readable schema with IDs & lineage",
    icon: FileCode2,
  },
];

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
  sessionTitle: string;
}

export function ExportDialog({
  open,
  onOpenChange,
  sessionId,
  sessionTitle,
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [includeTranscript, setIncludeTranscript] = useState(true);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [previewText, setPreviewText] = useState<string>("");
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadedName, setDownloadedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;

    Promise.resolve()
      .then(() => {
        if (!active) return;
        setIsLoadingPreview(true);
        setError(null);
      })
      .then(() =>
        fetchExportPreviewMarkdown(sessionId, {
          includeTranscript,
          includeArchived,
        })
      )
      .then((text) => {
        if (!active) return;
        setPreviewText(text);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load session export preview."
        );
      })
      .finally(() => {
        if (active) setIsLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [includeArchived, includeTranscript, open, sessionId]);

  async function handleCopyMarkdown() {
    if (!previewText) return;
    try {
      await navigator.clipboard.writeText(previewText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access is unavailable in this browser context.");
    }
  }

  async function handleDownload() {
    if (isDownloading) return;
    setError(null);
    setDownloadedName(null);
    setIsDownloading(true);
    try {
      const filename = await downloadSessionExport(sessionId, format, {
        includeTranscript,
        includeArchived,
      });
      setDownloadedName(filename);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Export download failed. Please try again."
      );
    } finally {
      setIsDownloading(false);
    }
  }

  const activeFormatMeta =
    FORMAT_OPTIONS.find((item) => item.id === format) ?? FORMAT_OPTIONS[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border-border bg-card text-foreground sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-semibold">
            <Download className="size-4 text-[var(--editorial-accent)]" />
            <span>Export Brainstorm Session</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Export <span className="font-medium text-foreground">{sessionTitle}</span> as Markdown, PDF, or JSON.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            {FORMAT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = format === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFormat(option.id)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors",
                    selected
                      ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] shadow-2xs"
                      : "border-border bg-secondary/45 hover:border-[var(--editorial-accent-border)]"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={cn(
                        "size-4",
                        selected
                          ? "text-[var(--editorial-accent)]"
                          : "text-muted-foreground"
                      )}
                    />
                    <Badge
                      variant="outline"
                      className="h-4 rounded-full border-border bg-card px-1.5 font-mono text-[9px] text-muted-foreground"
                    >
                      {option.extension}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-foreground">
                    {option.label}
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 rounded-xl border border-border bg-secondary/45 px-3.5 py-2 text-xs text-foreground/85">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border accent-[var(--editorial-accent)]"
              />
              <span>Include chat transcript</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border accent-[var(--editorial-accent)]"
              />
              <span>Include archived ideas</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Document Preview
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!previewText || isLoadingPreview}
                onClick={() => void handleCopyMarkdown()}
                className="h-6 gap-1 rounded-full px-2.5 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copied ? "Copied Markdown" : "Copy Markdown"}</span>
              </Button>
            </div>

            <div className="rounded-xl border border-border bg-background p-3">
              {isLoadingPreview ? (
                <div className="flex h-44 items-center justify-center text-xs text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin text-[var(--editorial-accent)]" />
                  Rendering export preview...
                </div>
              ) : (
                <ScrollArea className="h-44 pr-2">
                  <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-foreground/85">
                    {previewText || "Nothing to preview yet."}
                  </pre>
                </ScrollArea>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-500 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {downloadedName && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
              <Check className="size-3.5 shrink-0 text-emerald-500" />
              <span>Downloaded {downloadedName}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 rounded-full border-border bg-secondary text-xs"
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
              className="h-8 gap-1.5 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
            >
              {isDownloading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              <span>
                {isDownloading
                  ? "Exporting..."
                  : `Download ${activeFormatMeta.extension.toUpperCase()}`}
              </span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
