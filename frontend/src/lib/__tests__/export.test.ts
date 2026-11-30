import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  buildExportUrl,
  fetchExportPreviewMarkdown,
  parseContentDispositionFilename,
} from "@/lib/api";

describe("export API helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("constructs query-parameterized export URLs for markdown, json, and pdf", () => {
    const sid = "11111111-1111-1111-1111-111111111111";
    expect(buildExportUrl(sid, "markdown")).toBe(
      `http://localhost:3001/api/export/${sid}/markdown?include_transcript=true&include_archived=false`
    );
    expect(
      buildExportUrl(sid, "pdf", {
        includeTranscript: false,
        includeArchived: true,
      })
    ).toBe(
      `http://localhost:3001/api/export/${sid}/pdf?include_transcript=false&include_archived=true`
    );
    expect(buildExportUrl(sid, "json")).toContain(`/api/export/${sid}/json`);
  });

  it("extracts attachment filenames cleanly from Content-Disposition headers", () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="ideaforge-campus-cafe.pdf"',
        "fallback.pdf"
      )
    ).toBe("ideaforge-campus-cafe.pdf");
    expect(
      parseContentDispositionFilename(
        "attachment; filename=session.md",
        "fallback.md"
      )
    ).toBe("session.md");
    expect(parseContentDispositionFilename(null, "fallback.json")).toBe(
      "fallback.json"
    );
  });

  it("fetches markdown preview text and surfaces ApiError on 404/401", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("# Test Session\n\n- Idea 1", {
          status: 200,
          headers: { "content-type": "text/markdown" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Session not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const preview = await fetchExportPreviewMarkdown("s1");
    expect(preview).toContain("# Test Session");

    await expect(fetchExportPreviewMarkdown("missing")).rejects.toThrow(
      ApiError
    );
  });
});
