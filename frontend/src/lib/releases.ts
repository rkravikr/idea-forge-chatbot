import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";

export const GITHUB_REPO_SLUG = "rkravikr/idea-forge-chatbot";
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO_SLUG}/releases/latest`;
const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO_SLUG}/releases/latest`;
const FALLBACK_VERSION = "0.1.3";

export interface ReleaseAssetDownload {
  kind: "exe" | "msi" | "zip";
  label: string;
  extension: string;
  filename: string;
  url: string;
  sizeBytes: number | null;
}

export interface LatestDesktopRelease {
  version: string;
  releaseUrl: string;
  publishedAt: string | null;
  exe: ReleaseAssetDownload;
  msi: ReleaseAssetDownload;
  zip: ReleaseAssetDownload;
  isLiveMetadata: boolean;
}

interface GitHubReleaseAssetRaw {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GitHubReleaseRaw {
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAssetRaw[];
}

const SESSION_CACHE_KEY = "spur.latest_desktop_release.v1";
const CACHE_TTL_MS = 10 * 60 * 1000;

export function buildFallbackRelease(): LatestDesktopRelease {
  const base = `https://github.com/${GITHUB_REPO_SLUG}/releases/latest/download`;
  return {
    version: `v${FALLBACK_VERSION}`,
    releaseUrl: RELEASES_PAGE_URL,
    publishedAt: null,
    exe: {
      kind: "exe",
      label: "Windows Installer",
      extension: ".exe",
      filename: `Spur_${FALLBACK_VERSION}_x64-setup.exe`,
      url: `${base}/Spur_${FALLBACK_VERSION}_x64-setup.exe`,
      sizeBytes: null,
    },
    msi: {
      kind: "msi",
      label: "Windows MSI",
      extension: ".msi",
      filename: `Spur_${FALLBACK_VERSION}_x64_en-US.msi`,
      url: `${base}/Spur_${FALLBACK_VERSION}_x64_en-US.msi`,
      sizeBytes: null,
    },
    zip: {
      kind: "zip",
      label: "Portable Archive",
      extension: ".zip",
      filename: `Spur_${FALLBACK_VERSION}_x64_portable.zip`,
      url: `${base}/Spur_${FALLBACK_VERSION}_x64_portable.zip`,
      sizeBytes: null,
    },
    isLiveMetadata: false,
  };
}

export function formatReleaseFileSize(bytes: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null;
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export function parseLatestReleasePayload(
  payload: GitHubReleaseRaw
): LatestDesktopRelease {
  const fallback = buildFallbackRelease();
  const tag = payload.tag_name?.trim() || fallback.version;
  const cleanVer = tag.replace(/^v/i, "");
  const assets = Array.isArray(payload.assets) ? payload.assets : [];

  const pickAsset = (
    kind: "exe" | "msi" | "zip",
    label: string,
    extension: string,
    matcher: (nameLower: string) => boolean,
    defaultAsset: ReleaseAssetDownload
  ): ReleaseAssetDownload => {
    const match = assets.find((item) => {
      const name = item.name?.trim() ?? "";
      return name.length > 0 && matcher(name.toLowerCase()) && Boolean(item.browser_download_url);
    });
    if (!match || !match.browser_download_url || !match.name) {
      return {
        ...defaultAsset,
        filename: defaultAsset.filename.replace(FALLBACK_VERSION, cleanVer),
        url: payload.html_url || fallback.releaseUrl,
      };
    }
    return {
      kind,
      label,
      extension,
      filename: match.name,
      url: match.browser_download_url,
      sizeBytes: typeof match.size === "number" ? match.size : null,
    };
  };

  return {
    version: tag,
    releaseUrl: payload.html_url || fallback.releaseUrl,
    publishedAt: payload.published_at ?? null,
    exe: pickAsset(
      "exe",
      "Windows Installer",
      ".exe",
      (n) => n.endsWith(".exe") && !n.endsWith(".sig"),
      fallback.exe
    ),
    msi: pickAsset(
      "msi",
      "Windows MSI",
      ".msi",
      (n) => n.endsWith(".msi") && !n.endsWith(".sig"),
      fallback.msi
    ),
    zip: pickAsset(
      "zip",
      "Portable Archive",
      ".zip",
      (n) => n.endsWith(".zip"),
      fallback.zip
    ),
    isLiveMetadata: true,
  };
}

let memoryCachedRelease: { data: LatestDesktopRelease; fetchedAt: number } | null = null;

function readSessionCachedRelease(): LatestDesktopRelease | null {
  if (memoryCachedRelease && Date.now() - memoryCachedRelease.fetchedAt < CACHE_TTL_MS) {
    return memoryCachedRelease.data;
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      data?: LatestDesktopRelease;
      fetchedAt?: number;
    };
    if (
      parsed?.data &&
      typeof parsed.fetchedAt === "number" &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      memoryCachedRelease = { data: parsed.data, fetchedAt: parsed.fetchedAt };
      return parsed.data;
    }
  } catch {
    // Ignore storage read failures
  }
  return null;
}

export async function fetchLatestDesktopRelease(): Promise<LatestDesktopRelease> {
  const cached = readSessionCachedRelease();
  if (cached) return cached;

  try {
    const response = await fetch(LATEST_RELEASE_API_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) {
      return buildFallbackRelease();
    }
    const raw = (await response.json()) as GitHubReleaseRaw;
    const parsed = parseLatestReleasePayload(raw);
    const now = Date.now();
    memoryCachedRelease = { data: parsed, fetchedAt: now };
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          SESSION_CACHE_KEY,
          JSON.stringify({ data: parsed, fetchedAt: now })
        );
      } catch {
        // Ignore storage write failures
      }
    }
    return parsed;
  } catch {
    return buildFallbackRelease();
  }
}

export function useLatestDesktopRelease(): {
  isDesktopApp: boolean;
  release: LatestDesktopRelease;
  isLoading: boolean;
} {
  const isDesktopApp = isTauri();
  const [release, setRelease] = useState<LatestDesktopRelease>(
    () => readSessionCachedRelease() ?? buildFallbackRelease()
  );
  const [isLoading, setIsLoading] = useState(!isDesktopApp);

  useEffect(() => {
    if (isDesktopApp) return;
    let active = true;
    fetchLatestDesktopRelease()
      .then((resolved) => {
        if (active) setRelease(resolved);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isDesktopApp]);

  return { isDesktopApp, release, isLoading };
}
