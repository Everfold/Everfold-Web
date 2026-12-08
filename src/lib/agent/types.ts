export type SemanticStatus =
  "idle" | "thinking" | "running" | "waiting" | "success" | "error" | "cancelled";

export type ExecutionMode = "chat" | "plan" | "auto";
export type ArtifactKind = "code" | "diff" | "markdown" | "html" | "log";
export type ConnectionState = "connected" | "connecting" | "disconnected";

export type NodeRole = "authority" | "worker";
export type NodeStatus = "online" | "degraded" | "offline";
export type NodeCapability =
  "loop_host" | "llm_gateway" | "tool_runtime" | "mcp_bridge" | "code_mode";

export type WorkspacePermissionLevel = "read_only" | "workspace_write" | "full_access";
export type WorkspaceCapability = "shell" | "file_edit" | "mcp" | "code_mode" | "network";

export interface WorkspaceDescriptor {
  id: string;
  name: string;
  fileScope: string;
  permissionLevel: WorkspacePermissionLevel;
  capabilities: WorkspaceCapability[];
  description?: string;
}

export interface NodeDescriptor {
  id: string;
  name: string;
  platform: string;
  roles: NodeRole[];
  status: NodeStatus;
  capabilities: NodeCapability[];
  latencyMs?: number;
  isLocalDevice?: boolean;
  workspaces: WorkspaceDescriptor[];
}

export interface NodeAttribution {
  nodeId: string;
  nodeName: string;
  platform: string;
}

export type ModelCapability = "reasoning" | "tool_use" | "vision" | "code_mode";
export type ReasoningEffort = "low" | "medium" | "high" | "max";

export interface ModelDescriptor {
  id: string;
  displayName: string;
  provider: string;
  contextWindowLabel: string;
  hostNodeName: string;
  capabilities: ModelCapability[];
  supportedEfforts: ReasoningEffort[];
  defaultEffort?: ReasoningEffort;
  isDefault?: boolean;
}

export type LoopState =
  "idle" | "planning" | "executing_action" | "paused" | "awaiting_input" | "completed" | "failed";

export type ActionKind = "llm_request" | "tool_call" | "mcp_call" | "code_mode";

export interface SessionAttachment {
  id: string;
  displayName: string;
  mimeType: string;
  sizeBytes?: number;
  previewUrl?: string;
}

export interface SessionRuntimeContext {
  nodeId: string;
  nodeName: string;
  nodePlatform: string;
  workspaceId?: string;
  workspaceName: string;
  workspaceFileScope: string;
  workspacePermission?: WorkspacePermissionLevel;
  workspaceCapabilities: WorkspaceCapability[];
}

export interface SessionSearchFilter {
  workspaceName?: string;
  nodeName?: string;
  loopState?: LoopState;
  includeArchived: boolean;
}

export type SessionMatchSource = "title" | "message";

export interface SessionSearchHit {
  thread: Thread;
  matchedSnippet?: string;
  matchSource?: SessionMatchSource;
}

export interface Artifact {
  id: string;
  title: string;
  kind: ArtifactKind;
  language?: string;
  path?: string;
  content: string;
  updatedAt: string;
}

export interface TextBlock {
  type: "text";
  id: string;
  markdown: string;
}

export interface ReasoningBlockData {
  type: "reasoning";
  id: string;
  content: string;
  durationMs?: number;
  status: "streaming" | "done";
}

export interface ToolCallBlockData {
  type: "tool_call";
  id: string;
  toolName: string;
  summary: string;
  actionKind?: ActionKind;
  executedOn?: NodeAttribution;
  input: Record<string, unknown>;
  output?: string;
  status: "running" | "success" | "error";
  durationMs?: number;
  artifactId?: string;
}

export interface ApprovalBlockData {
  type: "approval";
  id: string;
  approvalId: string;
  action: string;
  summary: string;
  preview: string;
  riskLevel: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected";
  reason?: string;
}

export interface ArtifactRefBlockData {
  type: "artifact_ref";
  id: string;
  artifactId: string;
  title: string;
  kind: ArtifactKind;
}

export type ContentBlock =
  TextBlock | ReasoningBlockData | ToolCallBlockData | ApprovalBlockData | ArtifactRefBlockData;

export interface Message {
  id: string;
  role: "user" | "assistant";
  createdAt: string;
  blocks: ContentBlock[];
  attachments?: SessionAttachment[];
  runId?: string;
  status: "streaming" | "paused" | "awaiting_approval" | "done" | "error" | "cancelled";
}

export type AgentEvent =
  | {
      type: "run_started";
      seq: number;
      runId: string;
      timestamp: string;
      modelId: string;
      nodeId: string;
      workspaceId?: string;
      reasoningEffort?: ReasoningEffort;
    }
  | {
      type: "reasoning_delta";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      delta: string;
    }
  | {
      type: "reasoning_done";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      durationMs: number;
    }
  | {
      type: "text_delta";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      delta: string;
    }
  | {
      type: "tool_call_start";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      toolName: string;
      summary: string;
      actionKind?: ActionKind;
      executedOn?: NodeAttribution;
      input: Record<string, unknown>;
    }
  | {
      type: "tool_call_end";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      status: "success" | "error";
      output: string;
      durationMs: number;
      artifactId?: string;
    }
  | {
      type: "approval_required";
      seq: number;
      runId: string;
      timestamp: string;
      blockId: string;
      approvalId: string;
      action: string;
      summary: string;
      preview: string;
      riskLevel: "low" | "medium" | "high";
    }
  | {
      type: "approval_resolved";
      seq: number;
      runId: string;
      timestamp: string;
      approvalId: string;
      decision: "approve" | "reject";
      reason?: string;
    }
  | {
      type: "artifact_upsert";
      seq: number;
      runId: string;
      timestamp: string;
      artifact: Artifact;
    }
  | {
      type: "run_paused";
      seq: number;
      runId: string;
      timestamp: string;
    }
  | {
      type: "run_resumed";
      seq: number;
      runId: string;
      timestamp: string;
      steeringMessage?: string;
    }
  | {
      type: "run_completed";
      seq: number;
      runId: string;
      timestamp: string;
    }
  | {
      type: "run_failed";
      seq: number;
      runId: string;
      timestamp: string;
      error: string;
    }
  | {
      type: "run_cancelled";
      seq: number;
      runId: string;
      timestamp: string;
    };

export interface RunEventLogEntry {
  seq: number;
  timestamp: string;
  type: AgentEvent["type"];
  summary: string;
  raw: AgentEvent;
}

export interface Thread {
  id: string;
  title: string;
  modelId: string;
  reasoningEffort?: ReasoningEffort;
  runtimeContext: SessionRuntimeContext;
  mode: ExecutionMode;
  loopState: LoopState;
  isPinned: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  activeRunId: string | null;
  lastEventSeq: number;
  messages: Message[];
  artifacts: Record<string, Artifact>;
  eventLog: RunEventLogEntry[];
}

export function nowIso(): string {
  return new Date().toISOString();
}
