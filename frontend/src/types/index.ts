export type FrameworkType = "freeform" | "scamper" | "sixhats" | "template";

export type SessionStatus = "active" | "archived";

export type MessageRole = "user" | "assistant" | "system";

export type IdeaStatus = "raw" | "refined" | "actionable" | "archived";

export interface HealthStatus {
  status: string;
  app: string;
  environment: string;
  database: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url?: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfilePayload {
  name?: string;
  avatar_url?: string | null;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  access_token?: string;
}

export interface MessageResponse {
  detail: string;
}

export interface FreeModelInfo {
  id: string;
  name: string;
  tier: "Auto" | "S" | "A" | "B";
  context_length: number | null;
  summary: string;
  is_free_verified: boolean;
}

export interface ModelsListResponse {
  default_model: string;
  free_only_enforced: boolean;
  models: FreeModelInfo[];
}

export interface OpenRouterStatusResponse {
  configured: boolean;
  reachable: boolean;
  free_only_enforced: boolean;
  free_model_count: number;
  default_model: string;
  detail: string;
}

export interface SessionMessagesResponse {
  session_id: string;
  title: string;
  framework: FrameworkType;
  template_id?: string | null;
  template_name?: string | null;
  template_steps?: TemplateStep[] | null;
  settings?: Record<string, unknown>;
  model: string;
  messages: Message[];
}

export interface ChatStreamMeta {
  session_id: string;
  session_title?: string;
  user_message_id: string;
  model: string;
  fallback_used: boolean;
}

export interface ChatStreamDone extends ChatStreamMeta {
  assistant_message_id: string;
}

export interface TemplateStep {
  step: number;
  title: string;
  prompt: string;
}

export interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  system_prompt: string;
  steps: TemplateStep[] | null;
  is_built_in: boolean;
  created_at: string;
}

export interface TemplateListResponse {
  templates: Template[];
  total: number;
}

export interface TemplateCreatePayload {
  name: string;
  description?: string | null;
  category?: string | null;
  system_prompt: string;
  steps?: TemplateStep[] | null;
}

export interface BrainstormSession {
  id: string;
  user_id: string;
  title: string;
  framework: FrameworkType;
  template_id: string | null;
  status: SessionStatus;
  model: string;
  settings: Record<string, unknown>;
  message_count?: number;
  idea_count?: number;
  created_at: string;
  updated_at: string;
}

export interface SessionListResponse {
  sessions: BrainstormSession[];
  total: number;
}

export interface SessionCreatePayload {
  title?: string;
  framework?: FrameworkType;
  template_id?: string | null;
  model?: string;
  settings?: Record<string, unknown>;
}

export interface SessionUpdatePayload {
  title?: string;
  framework?: FrameworkType;
  status?: SessionStatus;
  model?: string;
  settings?: Record<string, unknown>;
}

export type BrainstormMode = FrameworkType | "shower";

export interface Message {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  metadata: Record<string, unknown>;
  order_index: number;
  created_at: string;
}

export interface Idea {
  id: string;
  session_id: string;
  message_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[];
  priority: number | null;
  status: IdeaStatus;
  parent_idea_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface IdeaListResponse {
  ideas: Idea[];
  total: number;
}

export interface IdeaCreatePayload {
  title: string;
  description?: string | null;
  category?: string | null;
  tags?: string[];
  priority?: number | null;
  status?: IdeaStatus;
  message_id?: string | null;
  parent_idea_id?: string | null;
}

export interface IdeaUpdatePayload {
  title?: string;
  description?: string | null;
  category?: string | null;
  tags?: string[];
  priority?: number | null;
  status?: IdeaStatus;
}

export interface IdeaExtractPayload {
  message_id?: string | null;
  text?: string | null;
  model?: string | null;
  max_ideas?: number;
}

export interface IdeaExtractResponse {
  extracted: Idea[];
  created_count: number;
  skipped_duplicates: number;
  method: "ai" | "heuristic" | "hybrid";
  model?: string | null;
}

export type RefinementAction = "expand" | "combine" | "challenge" | "reframe";

export interface ChatRefinePayload {
  action: RefinementAction;
  idea_ids: string[];
  instructions?: string | null;
  model?: string | null;
  create_child_card?: boolean;
}

export interface ChatRefineResponse {
  action: RefinementAction;
  session_id: string;
  model: string;
  fallback_used: boolean;
  analysis: string;
  message_id: string;
  refined_idea: Idea | null;
  parent_idea_ids: string[];
}

export interface MindMapNodeData {
  kind: "topic" | "branch" | "idea";
  label: string;
  description: string | null;
  category: string | null;
  status: IdeaStatus | null;
  priority: number | null;
  tags: string[];
  idea_id: string | null;
  parent_idea_id: string | null;
  child_count: number;
  idea_count: number;
}

export interface MindMapNodeItem {
  id: string;
  type: "topicNode" | "branchNode" | "ideaNode";
  position: { x: number; y: number };
  data: MindMapNodeData;
}

export interface MindMapEdgeItem {
  id: string;
  source: string;
  target: string;
  kind: "topic-branch" | "branch-idea" | "idea-refinement";
  animated: boolean;
}

export interface MindMapBranch {
  id: string;
  label: string;
  ideas: Idea[];
}

export interface MindMapResponse {
  session_id: string;
  topic: string;
  framework: FrameworkType;
  total_ideas: number;
  method: "structured" | "ai";
  model: string | null;
  branches: MindMapBranch[];
  nodes: MindMapNodeItem[];
  edges: MindMapEdgeItem[];
}
