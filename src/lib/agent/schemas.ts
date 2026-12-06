import * as v from "valibot";
import type { AgentEvent, AgentProfile, BackendConfig, Thread } from "./types";

const baseEventFields = {
  seq: v.number(),
  runId: v.string(),
  timestamp: v.string(),
};

const artifactKindSchema = v.picklist(["code", "diff", "markdown", "html", "log"]);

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
    agentId: v.string(),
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

export const agentProfileSchema = v.object({
  id: v.string(),
  name: v.string(),
  description: v.string(),
  model: v.string(),
  endpoint: v.string(),
  status: v.picklist(["online", "busy", "offline"]),
  tools: v.array(v.string()),
  mcpServers: v.array(
    v.object({
      name: v.string(),
      status: v.picklist(["connected", "degraded", "offline"]),
      toolCount: v.number(),
    }),
  ),
});

export const agentListSchema = v.array(agentProfileSchema);

export const backendConfigSchema = v.object({
  mode: v.picklist(["demo", "remote"]),
  baseUrl: v.string(),
});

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

export const threadSchema = v.object({
  id: v.string(),
  title: v.string(),
  agentId: v.string(),
  mode: v.picklist(["chat", "plan", "auto"]),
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
      runId: v.optional(v.string()),
      status: v.picklist(["streaming", "awaiting_approval", "done", "error", "cancelled"]),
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

export function parseAgentList(data: unknown): AgentProfile[] | null {
  const result = v.safeParse(agentListSchema, data);
  return result.success ? result.output : null;
}

export function parseBackendConfig(rawJson: string): BackendConfig | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const result = v.safeParse(backendConfigSchema, parsed);
    return result.success ? result.output : null;
  } catch {
    return null;
  }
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
