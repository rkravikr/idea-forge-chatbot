import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function readRootEnvDefaults(): Record<string, string> {
  const rootEnvPath = path.resolve(process.cwd(), "..", ".env");
  const defaults: Record<string, string> = {};
  if (!fs.existsSync(rootEnvPath)) {
    return defaults;
  }

  const lines = fs.readFileSync(rootEnvPath, "utf-8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const rawValue = line.slice(eqIndex + 1).trim();
    const cleanValue = rawValue.replace(/\s+#.*$/, "").replace(/^["']|["']$/g, "");
    if (key.startsWith("NEXT_PUBLIC_") && cleanValue) {
      defaults[key] = cleanValue;
    }
  }
  return defaults;
}

const rootEnv = readRootEnvDefaults();

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL ||
      rootEnv.NEXT_PUBLIC_API_URL ||
      "http://localhost:3001",
    NEXT_PUBLIC_APP_NAME:
      process.env.NEXT_PUBLIC_APP_NAME ||
      rootEnv.NEXT_PUBLIC_APP_NAME ||
      "IdeaForge",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
