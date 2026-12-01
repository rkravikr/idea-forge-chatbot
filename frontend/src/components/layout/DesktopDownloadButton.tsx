"use client";

import {
  ChevronDown,
  Download,
  ExternalLink,
  FileArchive,
  Monitor,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  formatReleaseFileSize,
  useLatestDesktopRelease,
  type ReleaseAssetDownload,
} from "@/lib/releases";
import { cn } from "@/lib/utils";

interface DesktopDownloadButtonProps {
  variant?: "hero" | "header" | "card";
  className?: string;
}

/**
 * Direct latest-release Desktop App downloader.
 * Automatically renders nothing inside the Tauri Desktop application (`isTauri() === true`).
 */
export function DesktopDownloadButton({
  variant = "hero",
  className,
}: DesktopDownloadButtonProps) {
  const { isDesktopApp, release } = useLatestDesktopRelease();

  if (isDesktopApp) {
    return null;
  }

  const options: Array<{
    asset: ReleaseAssetDownload;
    icon: typeof Download;
    badge?: string;
  }> = [
    { asset: release.exe, icon: Monitor, badge: "Recommended" },
    { asset: release.msi, icon: Package },
    { asset: release.zip, icon: FileArchive },
  ];

  if (variant === "card") {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        {options.map(({ asset, icon: Icon }) => {
          const sizeLabel = formatReleaseFileSize(asset.sizeBytes);
          return (
            <Button
              key={asset.kind}
              asChild
              variant={asset.kind === "exe" ? "default" : "outline"}
              size="sm"
              className={cn(
                "h-8 rounded-md px-3 text-xs",
                asset.kind !== "exe" && "border-border bg-card hover:bg-secondary"
              )}
            >
              <a href={asset.url} download={asset.filename} rel="noreferrer">
                <Icon className="mr-1.5 size-3.5" />
                <span>
                  {asset.extension.toUpperCase()}
                  {sizeLabel ? ` (${sizeLabel})` : ""}
                </span>
              </a>
            </Button>
          );
        })}
      </div>
    );
  }

  if (variant === "header") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "hidden h-9 rounded-full border-border bg-card/85 px-3.5 text-xs font-medium text-foreground hover:bg-secondary sm:inline-flex",
              className
            )}
          >
            <Download className="mr-1.5 size-3.5" />
            <span>Desktop</span>
            <ChevronDown className="ml-1 size-3 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <ReleaseDropdownContent options={options} release={release} />
      </DropdownMenu>
    );
  }

  return (
    <div className={cn("inline-flex items-center rounded-full shadow-xs", className)}>
      <Button
        asChild
        variant="outline"
        size="lg"
        className="h-11 rounded-l-full rounded-r-none border-r-0 border-border bg-card/90 pl-5 pr-4 text-sm font-semibold text-foreground hover:border-[var(--editorial-accent-border)] hover:bg-secondary"
      >
        <a
          href={release.exe.url}
          download={release.exe.filename}
          rel="noreferrer"
        >
          <Download className="mr-2 size-4" />
          <span>Download Desktop ({release.version})</span>
        </a>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="lg"
            aria-label="Choose desktop installer format (.exe, .msi, .zip)"
            className="h-11 rounded-l-none rounded-r-full border-border bg-card/90 px-3 text-foreground hover:border-[var(--editorial-accent-border)] hover:bg-secondary"
          >
            <ChevronDown className="size-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <ReleaseDropdownContent options={options} release={release} />
      </DropdownMenu>
    </div>
  );
}

function ReleaseDropdownContent({
  options,
  release,
}: {
  options: Array<{
    asset: ReleaseAssetDownload;
    icon: typeof Download;
    badge?: string;
  }>;
  release: ReturnType<typeof useLatestDesktopRelease>["release"];
}) {
  return (
    <DropdownMenuContent
      align="end"
      sideOffset={8}
      className="w-64 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
    >
      <DropdownMenuLabel className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
        <span>Windows x64</span>
        <span>{release.version}</span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />

      {options.map(({ asset, icon: Icon, badge }) => {
        const sizeLabel = formatReleaseFileSize(asset.sizeBytes);
        return (
          <DropdownMenuItem
            key={asset.kind}
            asChild
            className="cursor-pointer rounded-lg px-2.5 py-2 text-xs"
          >
            <a href={asset.url} download={asset.filename} rel="noreferrer">
              <Icon className="mr-2 size-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 font-medium text-foreground">
                  <span>
                    {asset.label} ({asset.extension})
                  </span>
                  {badge && (
                    <span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">
                      Best
                    </span>
                  )}
                </div>
                {sizeLabel && (
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {sizeLabel}
                  </div>
                )}
              </div>
            </a>
          </DropdownMenuItem>
        );
      })}

      <DropdownMenuSeparator />
      <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2 text-xs">
        <a href={release.releaseUrl} target="_blank" rel="noreferrer">
          <ExternalLink className="mr-2 size-3.5 text-muted-foreground" />
          <span>View release notes on GitHub</span>
        </a>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
