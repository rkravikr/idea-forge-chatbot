import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, buildApiUrl, getHealth } from "@/lib/api";
import {
  API_BASE_URL,
  APP_NAME,
  CURATED_FREE_MODELS,
  FRAMEWORK_ITEMS,
  TEMPLATE_PREVIEW_NAMES,
} from "@/lib/constants";

describe("constants", () => {
  it("exposes centralized temporary branding and curated models", () => {
    expect(APP_NAME).toBe("IdeaForge");
    expect(API_BASE_URL).toBe("http://localhost:3001");
    expect(CURATED_FREE_MODELS.some((m) => m.id === "auto")).toBe(true);
    expect(CURATED_FREE_MODELS.some((m) => m.id === "openrouter/free")).toBe(true);
    expect(FRAMEWORK_ITEMS).toHaveLength(4);
    expect(TEMPLATE_PREVIEW_NAMES).toHaveLength(7);
  });
});

describe("api client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normalizes path leading slashes in buildApiUrl", () => {
    expect(buildApiUrl("/api/health")).toBe("http://localhost:3001/api/health");
    expect(buildApiUrl("api/health")).toBe("http://localhost:3001/api/health");
  });

  it("fetches health status with credentials included", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "ok",
          app: "IdeaForge",
          environment: "development",
          database: "connected",
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const health = await getHealth();
    expect(health).toEqual({
      status: "ok",
      app: "IdeaForge",
      environment: "development",
      database: "connected",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/api/health");
    expect(init.credentials).toBe("include");
  });

  it("throws ApiError with backend detail on non-2xx responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Unauthorized session" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        })
      )
    );

    await expect(apiFetch("/api/sessions")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "Unauthorized session",
    });

    try {
      await apiFetch("/api/sessions");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
    }
  });
});
