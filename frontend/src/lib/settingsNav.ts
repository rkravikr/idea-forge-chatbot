export type SettingsSectionId =
  | "personalization"
  | "models"
  | "profile"
  | "archived"
  | "system";

export interface SettingsSectionMeta {
  id: SettingsSectionId;
  label: string;
  heading: string;
  description: string;
}

export const SETTINGS_SECTIONS: SettingsSectionMeta[] = [
  {
    id: "personalization",
    label: "Personalization",
    heading: "Personalization",
    description:
      "Customize your visual theme, idea extraction behavior, and chat display preferences.",
  },
  {
    id: "models",
    label: "Model Selection",
    heading: "Model Selection",
    description:
      "Choose your default free-tier AI model across Spur's strict $0 OpenRouter allowlist.",
  },
  {
    id: "profile",
    label: "Profile",
    heading: "Profile",
    description:
      "Review your Spur account details, session authentication, and sign-out controls.",
  },
  {
    id: "archived",
    label: "Archived Chats",
    heading: "Archived Chats",
    description:
      "Conversations tucked away from your active sidebar. Restore or permanently delete them anytime.",
  },
  {
    id: "system",
    label: "Shortcuts & System",
    heading: "Shortcuts & System",
    description:
      "Keyboard shortcuts and live FastAPI backend connectivity health.",
  },
];

export function resolveSettingsSection(
  rawSection: string | null | undefined
): SettingsSectionId {
  const normalized = (rawSection ?? "").trim().toLowerCase();
  const match = SETTINGS_SECTIONS.find((item) => item.id === normalized);
  return match ? match.id : "personalization";
}
