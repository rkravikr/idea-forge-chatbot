import { API_BASE_URL, getDesktopLaunchToken } from "@/lib/constants";
import type {
  AuthResponse,
  ChatRefinePayload,
  ChatRefineResponse,
  ChatStreamDone,
  ChatStreamMeta,
  FrameworkType,
  HealthStatus,
  Idea,
  IdeaCreatePayload,
  IdeaExtractPayload,
  IdeaExtractResponse,
  IdeaListResponse,
  IdeaStatus,
  IdeaUpdatePayload,
  LoginPayload,
  MessageResponse,
  MindMapResponse,
  ModelsListResponse,
  OpenRouterStatusResponse,
  RegisterPayload,
  SessionCreatePayload,
  SessionListResponse,
  SessionMessagesResponse,
  SessionStatus,
  SessionUpdatePayload,
  BrainstormSession,
  Template,
  TemplateCreatePayload,
  TemplateListResponse,
  UpdateProfilePayload,
  User,
} from "@/types";

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

function extractErrorMessage(detail: unknown, status: number): string {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first && typeof first === "object" && "msg" in first) {
      const msg = (first as { msg?: unknown }).msg;
      if (typeof msg === "string" && msg.trim()) {
        return msg.replace(/^Value error,\s*/i, "");
      }
    }
  }
  return `Request failed with status ${status}`;
}

const LOCAL_OPENROUTER_KEY_STORAGE = "spur.openrouter_api_key";
const ACCESS_TOKEN_STORAGE = "spur.access_token";

export function getAccessToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem(ACCESS_TOKEN_STORAGE) ?? "").trim();
  } catch {
    return "";
  }
}

export function setAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  const cleaned = token.trim();
  try {
    if (!cleaned) {
      window.localStorage.removeItem(ACCESS_TOKEN_STORAGE);
    } else {
      window.localStorage.setItem(ACCESS_TOKEN_STORAGE, cleaned);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getLocalOpenRouterKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem(LOCAL_OPENROUTER_KEY_STORAGE) ?? "").trim();
  } catch {
    return "";
  }
}

export function setLocalOpenRouterKey(apiKey: string): void {
  if (typeof window === "undefined") return;
  const cleaned = apiKey.trim();
  try {
    if (!cleaned) {
      window.localStorage.removeItem(LOCAL_OPENROUTER_KEY_STORAGE);
    } else {
      window.localStorage.setItem(LOCAL_OPENROUTER_KEY_STORAGE, cleaned);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function maskOpenRouterKey(apiKey: string): string | null {
  const cleaned = apiKey.trim();
  if (!cleaned) return null;
  if (cleaned.length > 10) {
    return `${cleaned.slice(0, 6)}••••${cleaned.slice(-4)}`;
  }
  return "••••••••";
}

function applySecurityHeaders(headers: Headers): void {
  const accessToken = getAccessToken();
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const localKey = getLocalOpenRouterKey();
  if (localKey && !headers.has("X-OpenRouter-Api-Key")) {
    headers.set("X-OpenRouter-Api-Key", localKey);
  }
  const launchToken = getDesktopLaunchToken();
  if (launchToken && !headers.has("X-Spur-Launch-Token")) {
    headers.set("X-Spur-Launch-Token", launchToken);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  applySecurityHeaders(headers);

  const response = await fetch(buildApiUrl(path), {
    ...options,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail: unknown }).detail
        : payload;
    throw new ApiError(extractErrorMessage(detail, response.status), response.status, detail);
  }

  return payload as T;
}

export async function getHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/api/health", {
    method: "GET",
    cache: "no-store",
  });
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (res.access_token) {
    setAccessToken(res.access_token);
  }
  return res;
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (res.access_token) {
    setAccessToken(res.access_token);
  }
  return res;
}

export async function logoutUser(): Promise<MessageResponse> {
  try {
    return await apiFetch<MessageResponse>("/api/auth/logout", {
      method: "POST",
    });
  } finally {
    setAccessToken("");
    setLocalOpenRouterKey("");
  }
}

export async function getCurrentUser(): Promise<User> {
  try {
    return await apiFetch<User>("/api/auth/me", {
      method: "GET",
      cache: "no-store",
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      setAccessToken("");
    }
    throw err;
  }
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<User> {
  return apiFetch<User>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function getModels(): Promise<ModelsListResponse> {
  return apiFetch<ModelsListResponse>("/api/models", {
    method: "GET",
    cache: "no-store",
  });
}

export async function getOpenRouterStatus(): Promise<OpenRouterStatusResponse> {
  return apiFetch<OpenRouterStatusResponse>("/api/models/status", {
    method: "GET",
    cache: "no-store",
  });
}

export interface OpenRouterKeyStatus {
  configured: boolean;
  masked_key: string | null;
}

export async function getOpenRouterKeyStatus(): Promise<OpenRouterKeyStatus> {
  return apiFetch<OpenRouterKeyStatus>("/api/settings/openrouter-key", {
    method: "GET",
    cache: "no-store",
  });
}

export async function saveOpenRouterKey(
  apiKey: string
): Promise<OpenRouterKeyStatus> {
  return apiFetch<OpenRouterKeyStatus>("/api/settings/openrouter-key", {
    method: "PUT",
    body: JSON.stringify({ api_key: apiKey }),
  });
}

export async function getSessionMessages(
  sessionId: string
): Promise<SessionMessagesResponse> {
  return apiFetch<SessionMessagesResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/messages`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function listSessions(params?: {
  status?: SessionStatus;
  q?: string;
}): Promise<SessionListResponse> {
  const search = new URLSearchParams();
  if (params?.status) search.set("status", params.status);
  if (params?.q && params.q.trim()) search.set("q", params.q.trim());
  const query = search.toString();
  return apiFetch<SessionListResponse>(
    `/api/sessions${query ? `?${query}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function createSession(
  payload: SessionCreatePayload
): Promise<BrainstormSession> {
  return apiFetch<BrainstormSession>("/api/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSession(
  sessionId: string
): Promise<BrainstormSession> {
  return apiFetch<BrainstormSession>(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function updateSession(
  sessionId: string,
  payload: SessionUpdatePayload
): Promise<BrainstormSession> {
  return apiFetch<BrainstormSession>(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteSession(
  sessionId: string
): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function listTemplates(
  category?: string
): Promise<TemplateListResponse> {
  const query = category && category.trim()
    ? `?category=${encodeURIComponent(category.trim())}`
    : "";
  return apiFetch<TemplateListResponse>(`/api/templates${query}`, {
    method: "GET",
    cache: "no-store",
  });
}

export async function createTemplate(
  payload: TemplateCreatePayload
): Promise<Template> {
  return apiFetch<Template>("/api/templates", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteTemplate(
  templateId: string
): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(
    `/api/templates/${encodeURIComponent(templateId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function listSessionIdeas(
  sessionId: string,
  params?: {
    status?: IdeaStatus;
    category?: string;
    q?: string;
  }
): Promise<IdeaListResponse> {
  const search = new URLSearchParams();
  if (params?.status) search.set("status", params.status);
  if (params?.category && params.category.trim()) {
    search.set("category", params.category.trim());
  }
  if (params?.q && params.q.trim()) {
    search.set("q", params.q.trim());
  }
  const query = search.toString();
  return apiFetch<IdeaListResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/ideas${query ? `?${query}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function createIdea(
  sessionId: string,
  payload: IdeaCreatePayload
): Promise<Idea> {
  return apiFetch<Idea>(
    `/api/sessions/${encodeURIComponent(sessionId)}/ideas`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function extractSessionIdeas(
  sessionId: string,
  payload: IdeaExtractPayload = {}
): Promise<IdeaExtractResponse> {
  return apiFetch<IdeaExtractResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/ideas/extract`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateIdea(
  ideaId: string,
  payload: IdeaUpdatePayload
): Promise<Idea> {
  return apiFetch<Idea>(`/api/ideas/${encodeURIComponent(ideaId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteIdea(ideaId: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>(`/api/ideas/${encodeURIComponent(ideaId)}`, {
    method: "DELETE",
  });
}

export async function refineIdeas(
  payload: ChatRefinePayload
): Promise<ChatRefineResponse> {
  return apiFetch<ChatRefineResponse>("/api/chat/refine", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSessionMindMap(
  sessionId: string,
  includeArchived = false
): Promise<MindMapResponse> {
  const query = includeArchived ? "?include_archived=true" : "";
  return apiFetch<MindMapResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/mindmap${query}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function clusterMindMapWithAi(
  sessionId: string,
  payload: { model?: string | null; include_archived?: boolean } = {}
): Promise<MindMapResponse> {
  return apiFetch<MindMapResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/mindmap/ai`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export type ExportFormat = "markdown" | "json" | "pdf";

export interface ExportOptions {
  includeTranscript?: boolean;
  includeArchived?: boolean;
}

export function buildExportUrl(
  sessionId: string,
  format: ExportFormat,
  options: ExportOptions = {}
): string {
  const params = new URLSearchParams();
  params.set(
    "include_transcript",
    String(options.includeTranscript ?? true)
  );
  params.set("include_archived", String(options.includeArchived ?? false));
  return buildApiUrl(
    `/api/export/${encodeURIComponent(sessionId)}/${format}?${params.toString()}`
  );
}

export function parseContentDispositionFilename(
  headerValue: string | null,
  fallback: string
): string {
  if (!headerValue) return fallback;
  const quoted = /filename="([^"]+)"/i.exec(headerValue);
  if (quoted?.[1]) return quoted[1];
  const bare = /filename=([^;\s]+)/i.exec(headerValue);
  if (bare?.[1]) return bare[1];
  return fallback;
}

export async function fetchExportPreviewMarkdown(
  sessionId: string,
  options: ExportOptions = {}
): Promise<string> {
  const headers = new Headers();
  applySecurityHeaders(headers);
  const response = await fetch(
    buildExportUrl(sessionId, "markdown", options),
    {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail: unknown }).detail
        : payload;
    throw new ApiError(
      extractErrorMessage(detail, response.status),
      response.status,
      detail
    );
  }

  return response.text();
}

export async function downloadSessionExport(
  sessionId: string,
  format: ExportFormat,
  options: ExportOptions = {}
): Promise<string> {
  const headers = new Headers();
  applySecurityHeaders(headers);
  const response = await fetch(buildExportUrl(sessionId, format, options), {
    method: "GET",
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail: unknown }).detail
        : payload;
    throw new ApiError(
      extractErrorMessage(detail, response.status),
      response.status,
      detail
    );
  }

  const ext = format === "markdown" ? "md" : format;
  const filename = parseContentDispositionFilename(
    response.headers.get("content-disposition"),
    `spur-export.${ext}`
  );
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return filename;
}

export interface ParsedSseEvent {
  event: string;
  data: unknown;
}

export function parseSseChunkBuffer(buffer: string): {
  events: ParsedSseEvent[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const remainder = blocks.pop() ?? "";
  const events: ParsedSseEvent[] = [];

  for (const block of blocks) {
    if (!block.trim()) continue;
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice("event:".length).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trimStart());
      }
    }

    if (dataLines.length === 0) continue;
    const rawData = dataLines.join("\n");
    try {
      events.push({ event: eventName, data: JSON.parse(rawData) });
    } catch {
      events.push({ event: eventName, data: rawData });
    }
  }

  return { events, remainder };
}

export interface StreamChatOptions {
  sessionId?: string | null;
  templateId?: string | null;
  templateStep?: number | null;
  framework?: FrameworkType | null;
  frameworkStep?: string | number | null;
  mode?: "shower" | null;
  message: string;
  model?: string;
  temperature?: number | null;
  signal?: AbortSignal;
  onMeta?: (meta: ChatStreamMeta) => void;
  onToken?: (token: string) => void;
  onDone?: (done: ChatStreamDone) => void;
}

export async function streamChatMessage(options: StreamChatOptions): Promise<void> {
  const headers = new Headers({
    "Content-Type": "application/json",
  });
  applySecurityHeaders(headers);

  const response = await fetch(buildApiUrl("/api/chat/stream"), {
    method: "POST",
    headers,
    credentials: "include",
    signal: options.signal,
    body: JSON.stringify({
      session_id: options.sessionId ?? null,
      template_id: options.templateId ?? null,
      template_step: options.templateStep ?? null,
      framework: options.framework ?? null,
      framework_step: options.frameworkStep ?? null,
      mode: options.mode ?? null,
      message: options.message,
      model: options.model ?? "auto",
      temperature: options.temperature ?? null,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail: unknown }).detail
        : payload;
    throw new ApiError(extractErrorMessage(detail, response.status), response.status, detail);
  }

  if (!response.body) {
    throw new ApiError("Streaming response body is unavailable", 500);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processEvents = (events: ParsedSseEvent[]) => {
    for (const evt of events) {
      if (evt.event === "meta" && evt.data && typeof evt.data === "object") {
        options.onMeta?.(evt.data as ChatStreamMeta);
      } else if (evt.event === "token" && evt.data && typeof evt.data === "object") {
        const token = (evt.data as { content?: unknown }).content;
        if (typeof token === "string" && token.length > 0) {
          options.onToken?.(token);
        }
      } else if (evt.event === "done" && evt.data && typeof evt.data === "object") {
        options.onDone?.(evt.data as ChatStreamDone);
      } else if (evt.event === "error") {
        const detail =
          evt.data && typeof evt.data === "object" && "detail" in evt.data
            ? (evt.data as { detail?: unknown }).detail
            : evt.data;
        throw new ApiError(extractErrorMessage(detail, 502), 502, detail);
      }
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parsed = parseSseChunkBuffer(buffer);
    buffer = parsed.remainder;
    processEvents(parsed.events);
  }

  if (buffer.trim()) {
    const parsed = parseSseChunkBuffer(`${buffer}\n\n`);
    processEvents(parsed.events);
  }
}
