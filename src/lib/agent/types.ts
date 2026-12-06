export type AgentStatus = "online" | "busy" | "offline";
export type SemanticStatus =
  "idle" | "thinking" | "running" | "waiting" | "success" | "error" | "cancelled";
export type ExecutionMode = "chat" | "plan" | "auto";
export type ArtifactKind = "code" | "diff" | "markdown" | "html" | "log";
export type ConnectionState = "connected" | "connecting" | "disconnected";

export interface McpServerInfo {
  name: string;
  status: "connected" | "degraded" | "offline";
  toolCount: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  description: string;
  model: string;
  endpoint: string;
  status: AgentStatus;
  tools: string[];
  mcpServers: McpServerInfo[];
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
  runId?: string;
  status: "streaming" | "awaiting_approval" | "done" | "error" | "cancelled";
}

export type AgentEvent =
  | {
      type: "run_started";
      seq: number;
      runId: string;
      timestamp: string;
      agentId: string;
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
  agentId: string;
  mode: ExecutionMode;
  createdAt: string;
  updatedAt: string;
  activeRunId: string | null;
  lastEventSeq: number;
  messages: Message[];
  artifacts: Record<string, Artifact>;
  eventLog: RunEventLogEntry[];
}

export interface BackendConfig {
  mode: "demo" | "remote";
  baseUrl: string;
}

export function nowIso(): string {
  return new Date().toISOString();
}
