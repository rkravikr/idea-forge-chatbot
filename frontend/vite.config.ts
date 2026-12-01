import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

function readRootEnvDefaults(): Record<string, string> {
  const rootEnvPath = path.resolve(__dirname, "..", ".env");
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
    if ((key.startsWith("VITE_") || key.startsWith("NEXT_PUBLIC_")) && cleanValue) {
      defaults[key] = cleanValue;
    }
  }
  return defaults;
}

const rootEnv = readRootEnvDefaults();

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    "import.meta.env.VITE_API_URL": JSON.stringify(
      process.env.VITE_API_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        rootEnv.VITE_API_URL ||
        rootEnv.NEXT_PUBLIC_API_URL ||
        "http://localhost:3001"
    ),
    "import.meta.env.VITE_APP_NAME": JSON.stringify(
      process.env.VITE_APP_NAME ||
        process.env.NEXT_PUBLIC_APP_NAME ||
        rootEnv.VITE_APP_NAME ||
        rootEnv.NEXT_PUBLIC_APP_NAME ||
        "Spur"
    ),
  },
  server: {
    port: 3000,
    strictPort: true,
  },
  preview: {
    port: 3000,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
