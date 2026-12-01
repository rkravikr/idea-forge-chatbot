import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiFetch,
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
} from "@/lib/api";
import { getInitials } from "@/lib/utils";

describe("auth API client helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleUser = {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Ada Lovelace",
    email: "ada@example.com",
    settings: {},
    created_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
  };

  it("calls POST /api/auth/register with credentials included", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: sampleUser }), {
        status: 201,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await registerUser({
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "Password123!",
    });

    expect(res.user).toEqual(sampleUser);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/api/auth/register");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
  });

  it("calls POST /api/auth/login, GET /api/auth/me, and POST /api/auth/logout", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: sampleUser }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleUser), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Logged out successfully" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const loginRes = await loginUser({ email: "ada@example.com", password: "Password123!" });
    expect(loginRes.user.email).toBe("ada@example.com");

    const meRes = await getCurrentUser();
    expect(meRes.name).toBe("Ada Lovelace");

    const logoutRes = await logoutUser();
    expect(logoutRes.detail).toBe("Logged out successfully");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("http://localhost:3001/api/auth/login");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("http://localhost:3001/api/auth/me");
    expect(fetchMock.mock.calls[2]?.[0]).toBe("http://localhost:3001/api/auth/logout");
  });

  it("calls PATCH /api/auth/me via updateProfile", async () => {
    const updatedUser = {
      ...sampleUser,
      name: "Ada Updated",
      avatar_url: "data:image/png;base64,iVBORw0KGgo=",
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(updatedUser), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await updateProfile({
      name: "Ada Updated",
      avatar_url: "data:image/png;base64,iVBORw0KGgo=",
    });

    expect(res).toEqual(updatedUser);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/api/auth/me");
    expect(init.method).toBe("PATCH");
    expect(init.credentials).toBe("include");
  });

  it("extracts readable validation messages from FastAPI 422 error arrays", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail: [
              {
                loc: ["body", "password"],
                msg: "Value error, Password must be at least 8 characters long",
                type: "value_error",
              },
            ],
          }),
          {
            status: 422,
            headers: { "content-type": "application/json" },
          }
        )
      )
    );

    await expect(
      apiFetch("/api/auth/register", { method: "POST", body: "{}" })
    ).rejects.toMatchObject({
      status: 422,
      message: "Password must be at least 8 characters long",
    });
  });
});

describe("getInitials", () => {
  it("computes initials across single, multi-word, and empty names", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
    expect(getInitials("Grace Brewster Murray Hopper")).toBe("GH");
    expect(getInitials("Ada")).toBe("AD");
    expect(getInitials("   ")).toBe("?");
  });
});
