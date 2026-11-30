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
      <DialogContent className="border-border bg-[#141417] text-foreground sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Download className="size-4 text-[#a78bfa]" />
            <span>Export Brainstorm Session</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Export <span className="text-zinc-200">{sessionTitle}</span> as Markdown, PDF, or JSON.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Format Picker */}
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
                    "flex flex-col items-start gap-1 rounded-[4px] border p-3 text-left transition-colors",
                    selected
                      ? "border-[#8b5cf6] bg-[#8b5cf6]/15 shadow-[0_0_12px_rgba(139,92,246,0.18)]"
                      : "border-border bg-[#09090b] hover:border-zinc-600"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={cn(
                        "size-4",
                        selected ? "text-[#a78bfa]" : "text-zinc-400"
                      )}
                    />
                    <Badge
                      variant="outline"
                      className="h-4 rounded-[2px] border-border bg-[#141417] px-1 font-mono text-[9px] text-zinc-400"
                    >
                      {option.extension}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-foreground">
                    {option.label}
                  </span>
                  <span className="text-[11px] leading-snug text-zinc-400">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Export Scope Toggles */}
          <div className="flex flex-wrap gap-4 rounded-[4px] border border-border bg-[#09090b] px-3 py-2 text-xs text-zinc-300">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="h-3.5 w-3.5 rounded-[2px] border-border bg-[#141417] accent-[#8b5cf6]"
              />
              <span>Include chat transcript</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="h-3.5 w-3.5 rounded-[2px] border-border bg-[#141417] accent-[#8b5cf6]"
              />
              <span>Include archived ideas</span>
            </label>
          </div>

          {/* Markdown Live Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Document Preview
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!previewText || isLoadingPreview}
                onClick={() => void handleCopyMarkdown()}
                className="h-6 gap-1 rounded-[4px] px-2 text-[11px] text-zinc-300 hover:bg-[#1c1c1f]"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-400" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copied ? "Copied Markdown" : "Copy Markdown"}</span>
              </Button>
            </div>

            <div className="rounded-[4px] border border-border bg-[#09090b] p-3">
              {isLoadingPreview ? (
                <div className="flex h-44 items-center justify-center text-xs text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin text-[#a78bfa]" />
                  Rendering export preview...
                </div>
              ) : (
                <ScrollArea className="h-44 pr-2">
                  <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-zinc-300">
                    {previewText || "Nothing to preview yet."}
                  </pre>
                </ScrollArea>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {downloadedName && (
            <div className="flex items-center gap-2 rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <Check className="size-3.5 shrink-0 text-emerald-400" />
              <span>Downloaded {downloadedName}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 rounded-[4px] border-border bg-[#18181b] text-xs"
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
              className="h-8 gap-1.5 rounded-[4px] bg-[#8b5cf6] text-xs text-white hover:bg-[#7c3aed]"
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
