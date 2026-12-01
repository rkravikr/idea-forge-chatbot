import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiFetch,
  buildApiUrl,
  getAccessToken,
  getHealth,
  getLocalOpenRouterKey,
  maskOpenRouterKey,
  setAccessToken,
  setLocalOpenRouterKey,
} from "@/lib/api";
import {
  API_BASE_URL,
  APP_NAME,
  CURATED_FREE_MODELS,
  FRAMEWORK_ITEMS,
  TEMPLATE_PREVIEW_NAMES,
} from "@/lib/constants";

describe("constants", () => {
  it("exposes centralized branding and curated models", () => {
    expect(APP_NAME).toBe("Spur");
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
    vi.unstubAllGlobals();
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
          app: "Spur",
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
      app: "Spur",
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

  it("stores OpenRouter key locally on device and sends security headers", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      __SPUR_LAUNCH_TOKEN__: "launch-token-123",
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });

    setLocalOpenRouterKey("sk-or-v1-localtest987654");
    setAccessToken("jwt-access-token-abc");
    expect(getLocalOpenRouterKey()).toBe("sk-or-v1-localtest987654");
    expect(getAccessToken()).toBe("jwt-access-token-abc");
    expect(maskOpenRouterKey("sk-or-v1-localtest987654")).toBe("sk-or-••••7654");

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ configured: true, reachable: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/api/models/status");
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer jwt-access-token-abc");
    expect(headers.get("X-OpenRouter-Api-Key")).toBe("sk-or-v1-localtest987654");
    expect(headers.get("X-Spur-Launch-Token")).toBe("launch-token-123");

    setLocalOpenRouterKey("");
    setAccessToken("");
    expect(getLocalOpenRouterKey()).toBe("");
    expect(getAccessToken()).toBe("");
  });
});
