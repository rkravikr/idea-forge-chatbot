"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { getModels, getOpenRouterStatus } from "@/lib/api";
import { CURATED_FREE_MODELS } from "@/lib/constants";
import type { FreeModelInfo, OpenRouterStatusResponse } from "@/types";

export interface ModelContextValue {
  models: FreeModelInfo[];
  selectedModel: string;
  setSelectedModel: (modelId: string) => void;
  status: OpenRouterStatusResponse | null;
  isLoading: boolean;
  refreshModels: () => Promise<void>;
}

const ModelContext = createContext<ModelContextValue | null>(null);

export function ModelProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [models, setModels] = useState<FreeModelInfo[]>(CURATED_FREE_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>("auto");
  const [status, setStatus] = useState<OpenRouterStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshModels = useCallback(async () => {
    setIsLoading(true);
    try {
      const [modelsRes, statusRes] = await Promise.all([
        getModels(),
        getOpenRouterStatus().catch(() => null),
      ]);
      if (modelsRes.models.length > 0) {
        setModels(modelsRes.models);
      }
      if (statusRes) {
        setStatus(statusRes);
      }
    } catch {
      // Fall back silently to curated static list when backend is offline
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    Promise.all([
      getModels().catch(() => null),
      getOpenRouterStatus().catch(() => null),
    ]).then(([modelsRes, statusRes]) => {
      if (!active) return;
      if (modelsRes && modelsRes.models.length > 0) {
        setModels(modelsRes.models);
      }
      if (statusRes) {
        setStatus(statusRes);
      }
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const value = useMemo<ModelContextValue>(
    () => ({
      models,
      selectedModel,
      setSelectedModel,
      status,
      isLoading,
      refreshModels,
    }),
    [models, selectedModel, status, isLoading, refreshModels]
  );

  return <ModelContext.Provider value={value}>{children}</ModelContext.Provider>;
}

export function useModelContext(): ModelContextValue {
  const context = useContext(ModelContext);
  if (!context) {
    throw new Error("useModels must be used within a ModelProvider");
  }
  return context;
}
