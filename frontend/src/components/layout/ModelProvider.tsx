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

const MODEL_STORAGE_KEY = "spur_selected_model";
const AUTO_EXTRACT_STORAGE_KEY = "spur_auto_extract";
const SHOW_MODEL_DETAILS_KEY = "spur_show_model_details";

export interface ModelContextValue {
  models: FreeModelInfo[];
  selectedModel: string;
  setSelectedModel: (modelId: string) => void;
  autoExtract: boolean;
  setAutoExtract: (enabled: boolean) => void;
  showModelDetails: boolean;
  setShowModelDetails: (visible: boolean) => void;
  status: OpenRouterStatusResponse | null;
  isLoading: boolean;
  refreshModels: () => Promise<void>;
}

const ModelContext = createContext<ModelContextValue | null>(null);

function readBoolPref(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // Ignore storage restrictions
  }
  return fallback;
}

export function ModelProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [models, setModels] = useState<FreeModelInfo[]>(CURATED_FREE_MODELS);
  const [selectedModel, setSelectedModelState] = useState<string>("auto");
  const [autoExtract, setAutoExtractState] = useState<boolean>(true);
  const [showModelDetails, setShowModelDetailsState] = useState<boolean>(false);
  const [status, setStatus] = useState<OpenRouterStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Hydrate persisted user preferences cleanly after mount without hydration mismatch.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || typeof window === "undefined") return;
      try {
        const savedModel = window.localStorage.getItem(MODEL_STORAGE_KEY);
        if (savedModel && savedModel.trim()) {
          setSelectedModelState(savedModel.trim());
        }
      } catch {
        // Ignore storage restrictions
      }
      setAutoExtractState(readBoolPref(AUTO_EXTRACT_STORAGE_KEY, true));
      setShowModelDetailsState(readBoolPref(SHOW_MODEL_DETAILS_KEY, false));
    });
    return () => {
      active = false;
    };
  }, []);

  const setSelectedModel = useCallback((modelId: string) => {
    setSelectedModelState(modelId);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(MODEL_STORAGE_KEY, modelId);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, []);

  const setAutoExtract = useCallback((enabled: boolean) => {
    setAutoExtractState(enabled);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(AUTO_EXTRACT_STORAGE_KEY, String(enabled));
      } catch {
        // Ignore storage restrictions
      }
    }
  }, []);

  const setShowModelDetails = useCallback((visible: boolean) => {
    setShowModelDetailsState(visible);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SHOW_MODEL_DETAILS_KEY, String(visible));
      } catch {
        // Ignore storage restrictions
      }
    }
  }, []);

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
      autoExtract,
      setAutoExtract,
      showModelDetails,
      setShowModelDetails,
      status,
      isLoading,
      refreshModels,
    }),
    [
      models,
      selectedModel,
      setSelectedModel,
      autoExtract,
      setAutoExtract,
      showModelDetails,
      setShowModelDetails,
      status,
      isLoading,
      refreshModels,
    ]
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
