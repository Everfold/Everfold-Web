import type {
  ActionKind,
  LoopState,
  ModelCapability,
  NodeCapability,
  ReasoningEffort,
  SemanticStatus,
  WorkspaceCapability,
  WorkspacePermissionLevel,
} from "./types";
import type { MessageKey } from "#lib/i18n/index.svelte";

export const WORKSPACE_PERMISSION_KEYS: Record<WorkspacePermissionLevel, MessageKey> = {
  read_only: "context.permReadOnly",
  workspace_write: "context.permWorkspaceWrite",
  full_access: "context.permFullAccess",
};

export const WORKSPACE_CAPABILITY_KEYS: Record<WorkspaceCapability, MessageKey> = {
  shell: "context.capShell",
  file_edit: "context.capFileEdit",
  mcp: "context.capMcp",
  code_mode: "context.capCodeMode",
  network: "context.capNetwork",
};

export const NODE_CAPABILITY_KEYS: Record<NodeCapability, MessageKey> = {
  loop_host: "nodes.capLoopHost",
  llm_gateway: "nodes.capLlmGateway",
  tool_runtime: "nodes.capToolRuntime",
  mcp_bridge: "nodes.capMcpBridge",
  code_mode: "nodes.capCodeMode",
};

export const MODEL_CAPABILITY_KEYS: Record<ModelCapability, MessageKey> = {
  reasoning: "model.capReasoning",
  tool_use: "model.capToolUse",
  vision: "model.capVision",
  code_mode: "model.capCodeMode",
};

export const REASONING_EFFORT_KEYS: Record<ReasoningEffort, MessageKey> = {
  low: "model.effortLow",
  medium: "model.effortMedium",
  high: "model.effortHigh",
  max: "model.effortMax",
};

export const ACTION_KIND_KEYS: Record<ActionKind, MessageKey> = {
  llm_request: "chat.actionKindLlm",
  tool_call: "chat.actionKindTool",
  mcp_call: "chat.actionKindMcp",
  code_mode: "chat.actionKindCodeMode",
};

export const LOOP_STATE_KEYS: Record<LoopState, MessageKey> = {
  idle: "status.idle",
  planning: "status.thinking",
  executing_action: "status.running",
  paused: "status.paused",
  awaiting_input: "status.waiting",
  completed: "status.success",
  failed: "status.error",
};

export function loopStateToSemanticStatus(state: LoopState): SemanticStatus {
  switch (state) {
    case "planning":
      return "thinking";
    case "executing_action":
      return "running";
    case "paused":
    case "awaiting_input":
      return "waiting";
    case "completed":
      return "success";
    case "failed":
      return "error";
    case "idle":
      return "idle";
  }
}
