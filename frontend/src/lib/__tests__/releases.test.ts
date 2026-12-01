import { describe, expect, it } from "vitest";
import {
  buildFallbackRelease,
  formatReleaseFileSize,
  parseLatestReleasePayload,
} from "@/lib/releases";

describe("desktop release metadata helper", () => {
  it("parses .exe, .msi, and .zip assets from GitHub latest release payload", () => {
    const parsed = parseLatestReleasePayload({
      tag_name: "v0.1.5",
      html_url: "https://github.com/rkravikr/idea-forge-chatbot/releases/tag/v0.1.5",
      published_at: "2026-12-01T18:00:00Z",
      assets: [
        {
          name: "Spur_0.1.5_x64-setup.exe",
          browser_download_url: "https://example.com/Spur_0.1.5_x64-setup.exe",
          size: 6_200_000,
        },
        {
          name: "Spur_0.1.5_x64-setup.exe.sig",
          browser_download_url: "https://example.com/Spur_0.1.5_x64-setup.exe.sig",
          size: 432,
        },
        {
          name: "Spur_0.1.5_x64_en-US.msi",
          browser_download_url: "https://example.com/Spur_0.1.5_x64_en-US.msi",
          size: 8_600_000,
        },
        {
          name: "Spur_0.1.5_x64_portable.zip",
          browser_download_url: "https://example.com/Spur_0.1.5_x64_portable.zip",
          size: 8_300_000,
        },
      ],
    });

    expect(parsed.isLiveMetadata).toBe(true);
    expect(parsed.version).toBe("v0.1.5");
    expect(parsed.exe.url).toBe("https://example.com/Spur_0.1.5_x64-setup.exe");
    expect(parsed.msi.url).toBe("https://example.com/Spur_0.1.5_x64_en-US.msi");
    expect(parsed.zip.url).toBe("https://example.com/Spur_0.1.5_x64_portable.zip");
    expect(formatReleaseFileSize(parsed.exe.sizeBytes)).toBe("5.9 MB");
  });

  it("provides valid fallback release assets when GitHub API is unavailable", () => {
    const fallback = buildFallbackRelease();
    expect(fallback.isLiveMetadata).toBe(false);
    expect(fallback.exe.extension).toBe(".exe");
    expect(fallback.msi.extension).toBe(".msi");
    expect(fallback.zip.extension).toBe(".zip");
    expect(fallback.exe.url).toContain("/releases/latest/download/");
  });
});
