"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import {
  ApiError,
  createTemplate as apiCreateTemplate,
  deleteTemplate as apiDeleteTemplate,
  listTemplates as apiListTemplates,
} from "@/lib/api";
import type {
  BrainstormSession,
  Template,
  TemplateCreatePayload,
} from "@/types";

export interface TemplateContextValue {
  templates: Template[];
  isLoading: boolean;
  error: string | null;
  pickerOpen: boolean;
  setPickerOpen: (open: boolean) => void;
  refreshTemplates: () => Promise<void>;
  createTemplate: (payload: TemplateCreatePayload) => Promise<Template>;
  deleteTemplate: (templateId: string) => Promise<void>;
  startFromTemplate: (
    template: Template,
    topic?: string
  ) => Promise<BrainstormSession>;
}

const TemplateContext = createContext<TemplateContextValue | null>(null);

export function TemplateProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { selectedModel } = useModels();
  const { createSession } = useSession();

  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const refreshTemplates = useCallback(async () => {
    setError(null);
    try {
      const res = await apiListTemplates();
      setTemplates(res.templates);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load templates."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    apiListTemplates()
      .then((res) => {
        if (!active) return;
        setTemplates(res.templates);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load templates."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const createTemplate = useCallback(
    async (payload: TemplateCreatePayload): Promise<Template> => {
      const created = await apiCreateTemplate(payload);
      setTemplates((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const deleteTemplate = useCallback(async (templateId: string): Promise<void> => {
    await apiDeleteTemplate(templateId);
    setTemplates((prev) => prev.filter((item) => item.id !== templateId));
  }, []);

  const startFromTemplate = useCallback(
    async (template: Template, topic?: string): Promise<BrainstormSession> => {
      const cleanTopic = topic?.trim();
      const created = await createSession({
        title: cleanTopic ? `${template.name}: ${cleanTopic}` : template.name,
        framework: "template",
        template_id: template.id,
        model: selectedModel,
        settings: {
          template_step: template.steps?.[0]?.step ?? 1,
        },
      });
      setPickerOpen(false);
      router.push(`/chat/${created.id}`);
      return created;
    },
    [createSession, router, selectedModel]
  );

  const value = useMemo<TemplateContextValue>(
    () => ({
      templates,
      isLoading,
      error,
      pickerOpen,
      setPickerOpen,
      refreshTemplates,
      createTemplate,
      deleteTemplate,
      startFromTemplate,
    }),
    [
      templates,
      isLoading,
      error,
      pickerOpen,
      refreshTemplates,
      createTemplate,
      deleteTemplate,
      startFromTemplate,
    ]
  );

  return (
    <TemplateContext.Provider value={value}>{children}</TemplateContext.Provider>
  );
}

export function useTemplateContext(): TemplateContextValue {
  const context = useContext(TemplateContext);
  if (!context) {
    throw new Error("useTemplates must be used within a TemplateProvider");
  }
  return context;
}
