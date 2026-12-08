import * as v from "valibot";
import type { AgentEvent, ModelDescriptor, NodeDescriptor, Thread } from "./types";

const baseEventFields = {
  seq: v.number(),
  runId: v.string(),
  timestamp: v.string(),
};

const artifactKindSchema = v.picklist(["code", "diff", "markdown", "html", "log"]);
const reasoningEffortSchema = v.picklist(["low", "medium", "high", "max"]);
const actionKindSchema = v.picklist(["llm_request", "tool_call", "mcp_call", "code_mode"]);
const workspacePermissionSchema = v.picklist(["read_only", "workspace_write", "full_access"]);
const workspaceCapabilitySchema = v.picklist(["shell", "file_edit", "mcp", "code_mode", "network"]);

const nodeAttributionSchema = v.object({
  nodeId: v.string(),
  nodeName: v.string(),
  platform: v.string(),
});

export const artifactSchema = v.object({
  id: v.string(),
  title: v.string(),
  kind: artifactKindSchema,
  language: v.optional(v.string()),
  path: v.optional(v.string()),
  content: v.string(),
  updatedAt: v.string(),
});

export const agentEventSchema = v.variant("type", [
  v.object({
    ...baseEventFields,
    type: v.literal("run_started"),
    modelId: v.string(),
    nodeId: v.string(),
    workspaceId: v.optional(v.string()),
    reasoningEffort: v.optional(reasoningEffortSchema),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("reasoning_delta"),
    blockId: v.string(),
    delta: v.string(),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("reasoning_done"),
    blockId: v.string(),
    durationMs: v.number(),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("text_delta"),
    blockId: v.string(),
    delta: v.string(),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("tool_call_start"),
    blockId: v.string(),
    toolName: v.string(),
    summary: v.string(),
    actionKind: v.optional(actionKindSchema),
    executedOn: v.optional(nodeAttributionSchema),
    input: v.record(v.string(), v.unknown()),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("tool_call_end"),
    blockId: v.string(),
    status: v.picklist(["success", "error"]),
    output: v.string(),
    durationMs: v.number(),
    artifactId: v.optional(v.string()),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("approval_required"),
    blockId: v.string(),
    approvalId: v.string(),
    action: v.string(),
    summary: v.string(),
    preview: v.string(),
    riskLevel: v.picklist(["low", "medium", "high"]),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("approval_resolved"),
    approvalId: v.string(),
    decision: v.picklist(["approve", "reject"]),
    reason: v.optional(v.string()),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("artifact_upsert"),
    artifact: artifactSchema,
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("run_paused"),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("run_resumed"),
    steeringMessage: v.optional(v.string()),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("run_completed"),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("run_failed"),
    error: v.string(),
  }),
  v.object({
    ...baseEventFields,
    type: v.literal("run_cancelled"),
  }),
]);

export const workspaceDescriptorSchema = v.object({
  id: v.string(),
  name: v.string(),
  fileScope: v.string(),
  permissionLevel: workspacePermissionSchema,
  capabilities: v.array(workspaceCapabilitySchema),
  description: v.optional(v.string()),
});

export const nodeDescriptorSchema = v.object({
  id: v.string(),
  name: v.string(),
  platform: v.string(),
  roles: v.array(v.picklist(["authority", "worker"])),
  status: v.picklist(["online", "degraded", "offline"]),
  capabilities: v.array(
    v.picklist(["loop_host", "llm_gateway", "tool_runtime", "mcp_bridge", "code_mode"]),
  ),
  latencyMs: v.optional(v.number()),
  isLocalDevice: v.optional(v.boolean()),
  workspaces: v.array(workspaceDescriptorSchema),
});

export const nodeListSchema = v.array(nodeDescriptorSchema);

export const modelDescriptorSchema = v.object({
  id: v.string(),
  displayName: v.string(),
  provider: v.string(),
  contextWindowLabel: v.string(),
  hostNodeName: v.string(),
  capabilities: v.array(v.picklist(["reasoning", "tool_use", "vision", "code_mode"])),
  supportedEfforts: v.array(reasoningEffortSchema),
  defaultEffort: v.optional(reasoningEffortSchema),
  isDefault: v.optional(v.boolean()),
});

export const modelListSchema = v.array(modelDescriptorSchema);

const contentBlockSchema = v.variant("type", [
  v.object({ type: v.literal("text"), id: v.string(), markdown: v.string() }),
  v.object({
    type: v.literal("reasoning"),
    id: v.string(),
    content: v.string(),
    durationMs: v.optional(v.number()),
    status: v.picklist(["streaming", "done"]),
  }),
  v.object({
    type: v.literal("tool_call"),
    id: v.string(),
    toolName: v.string(),
    summary: v.string(),
    actionKind: v.optional(actionKindSchema),
    executedOn: v.optional(nodeAttributionSchema),
    input: v.record(v.string(), v.unknown()),
    output: v.optional(v.string()),
    status: v.picklist(["running", "success", "error"]),
    durationMs: v.optional(v.number()),
    artifactId: v.optional(v.string()),
  }),
  v.object({
    type: v.literal("approval"),
    id: v.string(),
    approvalId: v.string(),
    action: v.string(),
    summary: v.string(),
    preview: v.string(),
    riskLevel: v.picklist(["low", "medium", "high"]),
    status: v.picklist(["pending", "approved", "rejected"]),
    reason: v.optional(v.string()),
  }),
  v.object({
    type: v.literal("artifact_ref"),
    id: v.string(),
    artifactId: v.string(),
    title: v.string(),
    kind: artifactKindSchema,
  }),
]);

const attachmentSchema = v.object({
  id: v.string(),
  displayName: v.string(),
  mimeType: v.string(),
  sizeBytes: v.optional(v.number()),
  previewUrl: v.optional(v.string()),
});

const runtimeContextSchema = v.object({
  nodeId: v.string(),
  nodeName: v.string(),
  nodePlatform: v.string(),
  workspaceId: v.optional(v.string()),
  workspaceName: v.string(),
  workspaceFileScope: v.string(),
  workspacePermission: v.optional(workspacePermissionSchema),
  workspaceCapabilities: v.array(workspaceCapabilitySchema),
});

export const threadSchema = v.object({
  id: v.string(),
  title: v.string(),
  modelId: v.string(),
  reasoningEffort: v.optional(reasoningEffortSchema),
  runtimeContext: runtimeContextSchema,
  mode: v.picklist(["chat", "plan", "auto"]),
  loopState: v.picklist([
    "idle",
    "planning",
    "executing_action",
    "paused",
    "awaiting_input",
    "completed",
    "failed",
  ]),
  isPinned: v.boolean(),
  isArchived: v.boolean(),
  createdAt: v.string(),
  updatedAt: v.string(),
  activeRunId: v.nullable(v.string()),
  lastEventSeq: v.number(),
  messages: v.array(
    v.object({
      id: v.string(),
      role: v.picklist(["user", "assistant"]),
      createdAt: v.string(),
      blocks: v.array(contentBlockSchema),
      attachments: v.optional(v.array(attachmentSchema)),
      runId: v.optional(v.string()),
      status: v.picklist([
        "streaming",
        "paused",
        "awaiting_approval",
        "done",
        "error",
        "cancelled",
      ]),
    }),
  ),
  artifacts: v.record(v.string(), artifactSchema),
  eventLog: v.array(
    v.object({
      seq: v.number(),
      timestamp: v.string(),
      type: v.picklist([
        "run_started",
        "reasoning_delta",
        "reasoning_done",
        "text_delta",
        "tool_call_start",
        "tool_call_end",
        "approval_required",
        "approval_resolved",
        "artifact_upsert",
        "run_paused",
        "run_resumed",
        "run_completed",
        "run_failed",
        "run_cancelled",
      ]),
      summary: v.string(),
      raw: agentEventSchema,
    }),
  ),
});

export const threadListSchema = v.array(threadSchema);

export function parseAgentEvent(rawJson: string): AgentEvent | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const result = v.safeParse(agentEventSchema, parsed);
    return result.success ? result.output : null;
  } catch {
    return null;
  }
}

export function parseNodeList(data: unknown): NodeDescriptor[] | null {
  const result = v.safeParse(nodeListSchema, data);
  return result.success ? result.output : null;
}

export function parseModelList(data: unknown): ModelDescriptor[] | null {
  const result = v.safeParse(modelListSchema, data);
  return result.success ? result.output : null;
}

export function parseThreadList(rawJson: string): Thread[] | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const result = v.safeParse(threadListSchema, parsed);
    return result.success ? result.output : null;
  } catch {
    return null;
  }
}
