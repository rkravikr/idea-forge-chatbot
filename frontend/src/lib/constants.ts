import type { FrameworkType, FreeModelInfo } from "@/types";

/**
 * Centralized application metadata.
 * APP_NAME uses the temporary working placeholder "IdeaForge" until final
 * product branding is selected. Update NEXT_PUBLIC_APP_NAME in env to rename.
 */
export const APP_NAME =
  process.env.NEXT_PUBLIC_APP_NAME?.trim() || "IdeaForge";

export const APP_DESCRIPTION =
  "AI-powered brainstorming studio for structured ideation, idea refinement, and mind mapping.";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001"
).replace(/\/+$/, "");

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

export const TEMPLATE_PREVIEW_NAMES = [
  "Product Ideas",
  "Content & Blog Ideas",
  "Startup Ideas",
  "Problem Solving",
  "Creative Writing Prompts",
  "Marketing Campaigns",
  "Feature Brainstorm",
] as const;
