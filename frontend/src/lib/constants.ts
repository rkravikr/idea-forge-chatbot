import type { FrameworkType, FreeModelInfo } from "@/types";

declare global {
  interface Window {
    __SPUR_API_URL__?: string;
    __SPUR_LAUNCH_TOKEN__?: string;
  }
}

function readRuntimeEnv(key: "API_URL" | "APP_NAME"): string | undefined {
  const viteKey = key === "API_URL" ? "VITE_API_URL" : "VITE_APP_NAME";
  const nextKey = key === "API_URL" ? "NEXT_PUBLIC_API_URL" : "NEXT_PUBLIC_APP_NAME";
  const viteVal = (import.meta as { env?: Record<string, string | undefined> })?.env?.[viteKey];
  if (viteVal?.trim()) return viteVal.trim();
  if (typeof process !== "undefined" && process.env?.[nextKey]?.trim()) {
    return process.env[nextKey]?.trim();
  }
  return undefined;
}

/**
 * Centralized application metadata for Spur.
 * Override VITE_APP_NAME / VITE_API_URL in env, or inject window.__SPUR_API_URL__ in Tauri.
 */
export const APP_NAME = readRuntimeEnv("APP_NAME") || "Spur";

export const APP_DESCRIPTION =
  "AI-powered brainstorming studio for structured ideation, idea refinement, and mind mapping.";

export const API_BASE_URL = (
  (typeof window !== "undefined" ? window.__SPUR_API_URL__?.trim() : undefined) ||
  readRuntimeEnv("API_URL") ||
  "http://localhost:3001"
).replace(/\/+$/, "");

export function getDesktopLaunchToken(): string {
  if (typeof window === "undefined") return "";
  return window.__SPUR_LAUNCH_TOKEN__?.trim() || "";
}

export const CURATED_FREE_MODELS: FreeModelInfo[] = [
  {
    id: "auto",
    name: "Auto-Select (Best Free)",
    tier: "Auto",
    context_length: null,
    summary: "Tries top S/A-tier free models with automatic rate-limit fallback",
    is_free_verified: true,
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "NVIDIA: Nemotron 3 Ultra (free)",
    tier: "S",
    context_length: 1000000,
    summary: "Flagship 550B reasoning & deep creative synthesis (1M context)",
    is_free_verified: true,
  },
  {
    id: "google/gemma-4-31b-it:free",
    name: "Google: Gemma 4 31B (free)",
    tier: "S",
    context_length: 262144,
    summary: "Google Gemma 4 31B — fast, articulate ideation & templates",
    is_free_verified: true,
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    name: "NVIDIA: Nemotron 3.5 Super VL (free)",
    tier: "A",
    context_length: 1000000,
    summary: "High-capacity general brainstorming & structured outputs (1M context)",
    is_free_verified: true,
  },
  {
    id: "google/gemma-4-26b-a4b-it:free",
    name: "Google: Gemma 4 26B A4B (free)",
    tier: "A",
    context_length: 262144,
    summary: "MoE Gemma 4 26B — crisp, low-latency brainstorming",
    is_free_verified: true,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    name: "NVIDIA: Nemotron 3.5 Lightning (free)",
    tier: "A",
    context_length: 1000000,
    summary: "Fast long-context ideation and iterative chat (1M context)",
    is_free_verified: true,
  },
  {
    id: "openrouter/free",
    name: "Free Models Router",
    tier: "Auto",
    context_length: 200000,
    summary: "OpenRouter managed free-only router fallback",
    is_free_verified: true,
  },
];

export const FRAMEWORK_ITEMS: Array<{
  id: FrameworkType | "shower";
  label: string;
  description: string;
}> = [
  {
    id: "freeform",
    label: "Freeform",
    description: "Open-ended creative brainstorming",
  },
  {
    id: "scamper",
    label: "SCAMPER",
    description: "7-step guided transformation lens",
  },
  {
    id: "sixhats",
    label: "Six Thinking Hats",
    description: "Multi-perspective parallel thinking",
  },
  {
    id: "shower",
    label: "Idea Shower",
    description: "High-temperature rapid ideation",
  },
];

export interface ScamperStepItem {
  step: number;
  key: string;
  title: string;
  question: string;
}

export const SCAMPER_STEPS: ScamperStepItem[] = [
  {
    step: 1,
    key: "S",
    title: "Substitute",
    question: "What materials, roles, rules, channels, or steps can be swapped?",
  },
  {
    step: 2,
    key: "C",
    title: "Combine",
    question: "What features, workflows, audiences, or domains can be merged?",
  },
  {
    step: 3,
    key: "A",
    title: "Adapt",
    question: "What works in another industry or domain that can be adapted here?",
  },
  {
    step: 4,
    key: "M",
    title: "Modify",
    question: "What can be magnified, minimized, simplified, or exaggerated?",
  },
  {
    step: 5,
    key: "P",
    title: "Put to Other Use",
    question: "Who else could use this, or what unexpected problem could it solve?",
  },
  {
    step: 6,
    key: "E",
    title: "Eliminate",
    question: "What steps, features, costs, or assumptions can be stripped away?",
  },
  {
    step: 7,
    key: "R",
    title: "Reverse",
    question: "What happens if we flip the sequence, incentive, or constraint?",
  },
];

export interface ThinkingHatItem {
  id: string;
  name: string;
  focus: string;
  temperature: number;
  dotClass: string;
  prompt: string;
}

export const SIX_HATS: ThinkingHatItem[] = [
  {
    id: "white",
    name: "White Hat",
    focus: "Facts, data & knowledge gaps",
    temperature: 0.55,
    dotClass: "bg-zinc-200",
    prompt: "Examine the facts, real constraints, and missing information objectively.",
  },
  {
    id: "red",
    name: "Red Hat",
    focus: "Intuition, feelings & gut reactions",
    temperature: 0.85,
    dotClass: "bg-rose-400",
    prompt: "Explore gut instincts, emotional appeal, and user excitement or friction.",
  },
  {
    id: "black",
    name: "Black Hat",
    focus: "Caution, risks & critical flaws",
    temperature: 0.5,
    dotClass: "bg-zinc-500 ring-1 ring-zinc-300/60",
    prompt: "Stress-test weaknesses, risks, failure modes, and hard objections.",
  },
  {
    id: "yellow",
    name: "Yellow Hat",
    focus: "Optimism, upside & strategic value",
    temperature: 0.75,
    dotClass: "bg-amber-400",
    prompt: "Highlight the strongest upside, strategic benefits, and best-case value.",
  },
  {
    id: "green",
    name: "Green Hat",
    focus: "Creativity, lateral leaps & alternatives",
    temperature: 0.95,
    dotClass: "bg-emerald-400",
    prompt: "Generate wild lateral alternatives and bold new possibilities without judgment.",
  },
  {
    id: "blue",
    name: "Blue Hat",
    focus: "Process, synthesis & next actions",
    temperature: 0.6,
    dotClass: "bg-sky-400",
    prompt: "Synthesize themes, rank priorities, and outline a clear action agenda.",
  },
];

export const TEMPLATE_PREVIEW_NAMES = [
  "Product Ideas",
  "Content & Blog Ideas",
  "Startup Ideas",
  "Problem Solving",
  "Creative Writing Prompts",
  "Marketing Campaigns",
  "Feature Brainstorm",
] as const;
