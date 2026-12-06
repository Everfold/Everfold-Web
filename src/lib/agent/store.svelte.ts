import { createContext } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { t } from "#lib/i18n/index.svelte";
import {
  DEMO_AGENTS,
  DemoAgentClient,
  HttpAgentClient,
  type AgentClient,
  type HealthCheckResult,
} from "./client";
import { parseBackendConfig, parseThreadList } from "./schemas";
import {
  nowIso,
  type AgentEvent,
  type AgentProfile,
  type ApprovalBlockData,
  type BackendConfig,
  type ConnectionState,
  type ExecutionMode,
  type Message,
  type Thread,
} from "./types";

const CONFIG_STORAGE_KEY = "everfold:backend-config";
const THREADS_STORAGE_KEY = "everfold:threads";

export interface PendingApprovalItem {
  threadId: string;
  threadTitle: string;
  agentId: string;
  approval: ApprovalBlockData;
}

function summarizeEvent(event: AgentEvent): string {
  switch (event.type) {
    case "run_started":
      return `Run 启动 (${event.agentId})`;
    case "reasoning_delta":
      return "推理流输出";
    case "reasoning_done":
      return `推理完成 (${event.durationMs}ms)`;
    case "text_delta":
      return "正文流输出";
    case "tool_call_start":
      return `调用工具 ${event.toolName}`;
    case "tool_call_end":
      return `工具结束 (${event.status}, ${event.durationMs}ms)`;
    case "approval_required":
      return `请求人工审批: ${event.action}`;
    case "approval_resolved":
      return `审批结果: ${event.decision}`;
    case "artifact_upsert":
      return `更新 Artifact: ${event.artifact.title}`;
    case "run_completed":
      return "Run 完成";
    case "run_failed":
      return `Run 失败: ${event.error}`;
    case "run_cancelled":
      return "Run 已取消";
  }
}

export function createSeedThread(): Thread {
  const now = "2026-12-07T00:10:00.000Z";
  const artifactId = "art-seed-rust-gateway";
  return {
    id: "seed-axum-gateway",
    title: "Rust Axum 嵌入静态 SPA 路由设计",
    agentId: "everfold-coder",
    mode: "plan",
    createdAt: now,
    updatedAt: now,
    activeRunId: null,
    lastEventSeq: 4,
    artifacts: {
      [artifactId]: {
        id: artifactId,
        title: "src/static_spa.rs",
        kind: "code",
        language: "rust",
        path: "src/static_spa.rs",
        content: `use axum::{http::{header, StatusCode, Uri}, response::{IntoResponse, Response}};
use rust_embed::Embed;

#[derive(Embed)]
#[folder = "../Everfold-Web/build/"]
struct FrontendAssets;

pub async fn serve_spa(uri: Uri) -> Response {
    let path = uri.path().trim_start_matches('/');
    if !path.is_empty() {
        if let Some(file) = FrontendAssets::get(path) {
            let mime = mime_guess::from_path(path).first_or_octet_stream();
            let cache = if path.starts_with("_app/immutable/") {
                "public, max-age=31536000, immutable"
            } else {
                "no-cache"
            };
            return (
                [(header::CONTENT_TYPE, mime.as_ref()), (header::CACHE_CONTROL, cache)],
                file.data,
            ).into_response();
        }
    }

    match FrontendAssets::get("200.html") {
        Some(index) => (
            [(header::CONTENT_TYPE, "text/html; charset=utf-8"), (header::CACHE_CONTROL, "no-cache")],
            index.data,
        ).into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
      }
}`,
        updatedAt: now,
      },
    },
    messages: [
      {
        id: "msg-seed-1",
        role: "user",
        createdAt: now,
        status: "done",
        blocks: [
          {
            type: "text",
            id: "blk-seed-u1",
            markdown: "如何在 Rust Axum 单二进制中托管 SvelteKit adapter-static 的 200.html？",
          },
        ],
      },
      {
        id: "msg-seed-2",
        role: "assistant",
        createdAt: now,
        status: "done",
        runId: "run-seed-1",
        blocks: [
          {
            type: "reasoning",
            id: "blk-seed-r1",
            content:
              "需要确保 /api/* 路由优先匹配返回 JSON 404，/_app/immutable/* 开启强缓存，其余路径回落到 200.html 且禁用缓存。",
            durationMs: 320,
            status: "done",
          },
          {
            type: "tool_call",
            id: "blk-seed-t1",
            toolName: "workspace.read",
            summary: "读取 vite.config.ts 中的 adapter-static 输出配置",
            input: { path: "vite.config.ts" },
            output: 'pages: "build", fallback: "200.html", precompress: true',
            status: "success",
            durationMs: 42,
            artifactId,
          },
          {
            type: "artifact_ref",
            id: "blk-seed-a1",
            artifactId,
            title: "src/static_spa.rs",
            kind: "code",
          },
          {
            type: "text",
            id: "blk-seed-md1",
            markdown:
              "在 Rust Axum 中可使用 `rust-embed` 将 `build/` 目录直接编入二进制，并区分 `_app/immutable/` 与 `200.html` 的缓存策略：\n\n1. `/api/*` 路由必须在 fallback 之前注册。\n2. `/_app/immutable/*` 返回 `max-age=31536000, immutable`。\n3. `200.html` 返回 `Cache-Control: no-cache`，确保二进制升级后客户端立即加载新版本。\n\n右侧检查器已附上完整的 `src/static_spa.rs` 实现。",
          },
        ],
      },
    ],
    eventLog: [
      {
        seq: 1,
        timestamp: now,
        type: "run_started",
        summary: "Run 启动 (everfold-coder)",
        raw: {
          type: "run_started",
          seq: 1,
          runId: "run-seed-1",
          timestamp: now,
          agentId: "everfold-coder",
        },
      },
      {
        seq: 2,
        timestamp: now,
        type: "tool_call_end",
        summary: "工具结束 (success, 42ms)",
        raw: {
          type: "tool_call_end",
          seq: 2,
          runId: "run-seed-1",
          timestamp: now,
          blockId: "blk-seed-t1",
          status: "success",
          output: 'pages: "build", fallback: "200.html"',
          durationMs: 42,
          artifactId,
        },
      },
      {
        seq: 3,
        timestamp: now,
        type: "artifact_upsert",
        summary: "更新 Artifact: src/static_spa.rs",
        raw: {
          type: "artifact_upsert",
          seq: 3,
          runId: "run-seed-1",
          timestamp: now,
          artifact: {
            id: artifactId,
            title: "src/static_spa.rs",
            kind: "code",
            language: "rust",
            path: "src/static_spa.rs",
            content: "// see artifact panel",
            updatedAt: now,
          },
        },
      },
      {
        seq: 4,
        timestamp: now,
        type: "run_completed",
        summary: "Run 完成",
        raw: { type: "run_completed", seq: 4, runId: "run-seed-1", timestamp: now },
      },
    ],
  };
}

function loadInitialConfig(): BackendConfig {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = parseBackendConfig(raw);
        if (parsed) return parsed;
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return { mode: "demo", baseUrl: "/api/v1" };
}

function loadInitialThreads(): Thread[] {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(THREADS_STORAGE_KEY);
      if (raw) {
        const parsed = parseThreadList(raw);
        if (parsed) {
          return parsed.map((t) => ({ ...t, activeRunId: null }));
        }
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return [createSeedThread()];
}

export class WorkspaceStore {
  config = $state<BackendConfig>(loadInitialConfig());
  agents = $state<AgentProfile[]>(structuredClone(DEMO_AGENTS));
  selectedAgentId = $state<string>(DEMO_AGENTS[0].id);
  connectionState = $state<ConnectionState>("connected");
  threads = $state<Thread[]>(loadInitialThreads());

  inspectorOpen = $state<boolean>(false);
  inspectorTab = $state<"artifact" | "logs">("artifact");
  selectedArtifactId = $state<string | null>(null);
  mobileSidebarOpen = $state<boolean>(false);

  #demoClient = new DemoAgentClient();
  #runAbortControllers = new SvelteMap<string, AbortController>();

  pendingApprovals = $derived.by<PendingApprovalItem[]>(() => {
    const items: PendingApprovalItem[] = [];
    for (const thread of this.threads) {
      for (const msg of thread.messages) {
        for (const block of msg.blocks) {
          if (block.type === "approval" && block.status === "pending") {
            items.push({
              threadId: thread.id,
              threadTitle: thread.title,
              agentId: thread.agentId,
              approval: block,
            });
          }
        }
      }
    }
    return items;
  });

  runningThreadsCount = $derived.by<number>(
    () => this.threads.filter((t) => t.activeRunId !== null).length,
  );

  selectedAgent = $derived<AgentProfile>(
    this.agents.find((a) => a.id === this.selectedAgentId) ?? this.agents[0],
  );

  #getClient(): AgentClient {
    return this.config.mode === "demo"
      ? this.#demoClient
      : new HttpAgentClient(this.config.baseUrl);
  }

  #persistConfig(): void {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(this.config));
      }
    } catch {
      // Ignore storage write error
    }
  }

  #persistThreads(): void {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(this.threads));
      }
    } catch {
      // Ignore storage write error
    }
  }

  getThread(threadId: string): Thread | undefined {
    return this.threads.find((t) => t.id === threadId);
  }

  getAgent(agentId: string): AgentProfile | undefined {
    return this.agents.find((a) => a.id === agentId);
  }

  createThread(agentId?: string, initialTitle?: string): Thread {
    const now = nowIso();
    const thread: Thread = {
      id: `thr-${crypto.randomUUID().slice(0, 8)}`,
      title: initialTitle ?? t("chat.defaultThreadTitle"),
      agentId: agentId ?? this.selectedAgentId,
      mode: "plan",
      createdAt: now,
      updatedAt: now,
      activeRunId: null,
      lastEventSeq: 0,
      messages: [],
      artifacts: {},
      eventLog: [],
    };
    this.threads = [thread, ...this.threads];
    this.#persistThreads();
    return thread;
  }

  deleteThread(threadId: string): void {
    void this.cancelActiveRun(threadId);
    this.threads = this.threads.filter((t) => t.id !== threadId);
    this.#persistThreads();
  }

  async refreshAgents(): Promise<void> {
    this.connectionState = "connecting";
    try {
      const list = await this.#getClient().listAgents();
      if (list.length > 0) {
        this.agents = list;
        if (!list.some((a) => a.id === this.selectedAgentId)) {
          this.selectedAgentId = list[0].id;
        }
      }
      this.connectionState = "connected";
    } catch {
      this.connectionState = "disconnected";
    }
  }

  async checkHealth(): Promise<HealthCheckResult> {
    this.connectionState = "connecting";
    const result = await this.#getClient().healthCheck();
    this.connectionState = result.ok ? "connected" : "disconnected";
    return result;
  }

  async updateConfig(next: BackendConfig): Promise<void> {
    this.config = { ...next };
    this.#persistConfig();
    await this.refreshAgents();
  }

  resetDemoData(): void {
    for (const ctrl of this.#runAbortControllers.values()) {
      ctrl.abort();
    }
    this.#runAbortControllers.clear();
    this.threads = [createSeedThread()];
    this.selectedArtifactId = null;
    this.inspectorOpen = false;
    this.#persistThreads();
  }

  openArtifact(artifactId: string): void {
    this.selectedArtifactId = artifactId;
    this.inspectorTab = "artifact";
    this.inspectorOpen = true;
  }

  openLogs(): void {
    this.inspectorTab = "logs";
    this.inspectorOpen = true;
  }

  async sendMessage(threadId: string, prompt: string, mode: ExecutionMode): Promise<void> {
    const trimmed = prompt.trim();
    if (!trimmed) return;

    const thread = this.getThread(threadId);
    if (!thread || thread.activeRunId) return;

    const now = nowIso();
    if (thread.messages.length === 0) {
      thread.title = trimmed.length > 28 ? `${trimmed.slice(0, 28)}…` : trimmed;
    }
    thread.mode = mode;
    thread.updatedAt = now;
    thread.lastEventSeq = 0;

    const userMsg: Message = {
      id: `msg-u-${crypto.randomUUID().slice(0, 8)}`,
      role: "user",
      createdAt: now,
      status: "done",
      blocks: [
        {
          type: "text",
          id: `blk-u-${crypto.randomUUID().slice(0, 8)}`,
          markdown: trimmed,
        },
      ],
    };

    const assistantMsg: Message = {
      id: `msg-a-${crypto.randomUUID().slice(0, 8)}`,
      role: "assistant",
      createdAt: now,
      status: "streaming",
      blocks: [],
    };

    thread.messages.push(userMsg, assistantMsg);
    thread.activeRunId = "pending";
    this.#persistThreads();

    const controller = new AbortController();
    this.#runAbortControllers.set(threadId, controller);
    this.connectionState = "connecting";

    try {
      const client = this.#getClient();
      const result = await client.startRun({
        threadId,
        agentId: thread.agentId,
        mode,
        prompt: trimmed,
        signal: controller.signal,
        onEvent: (event) => {
          this.connectionState = "connected";
          this.applyEvent(threadId, event);
        },
      });
      if (assistantMsg.runId === undefined) {
        assistantMsg.runId = result.runId;
      }
      if (thread.activeRunId === "pending") {
        thread.activeRunId = null;
      }
      this.#persistThreads();
    } catch (err) {
      if (!controller.signal.aborted) {
        this.connectionState = "disconnected";
        assistantMsg.status = "error";
        assistantMsg.blocks.push({
          type: "text",
          id: `blk-err-${crypto.randomUUID().slice(0, 8)}`,
          markdown: t("agent.runInterrupted", {
            error: err instanceof Error ? err.message : "Unknown error",
          }),
        });
      }
      thread.activeRunId = null;
      this.#persistThreads();
    } finally {
      this.#runAbortControllers.delete(threadId);
    }
  }

  async approveAction(
    threadId: string,
    approvalId: string,
    decision: "approve" | "reject",
    reason?: string,
  ): Promise<void> {
    await this.#getClient().submitApproval({ approvalId, decision, reason });
    const thread = this.getThread(threadId);
    if (!thread) return;

    // Ensure UI updates cleanly even if remote SSE hasn't delivered approval_resolved yet
    for (const msg of thread.messages) {
      for (const block of msg.blocks) {
        if (
          block.type === "approval" &&
          block.approvalId === approvalId &&
          block.status === "pending"
        ) {
          block.status = decision === "approve" ? "approved" : "rejected";
          if (reason) block.reason = reason;
          msg.status = "streaming";
        }
      }
    }
    this.#persistThreads();
  }

  async cancelActiveRun(threadId: string): Promise<void> {
    const thread = this.getThread(threadId);
    const ctrl = this.#runAbortControllers.get(threadId);
    if (ctrl) {
      ctrl.abort();
      this.#runAbortControllers.delete(threadId);
    }
    if (thread?.activeRunId && thread.activeRunId !== "pending") {
      try {
        await this.#getClient().cancelRun(thread.activeRunId);
      } catch {
        // Ignore remote cancel network errors after local abort
      }
    }
    if (thread) {
      thread.activeRunId = null;
      const lastMsg = thread.messages.at(-1);
      if (
        lastMsg &&
        lastMsg.role === "assistant" &&
        (lastMsg.status === "streaming" || lastMsg.status === "awaiting_approval")
      ) {
        lastMsg.status = "cancelled";
      }
      this.#persistThreads();
    }
  }

  applyEvent(threadId: string, event: AgentEvent): void {
    const thread = this.getThread(threadId);
    if (!thread) return;

    if (event.seq <= thread.lastEventSeq) {
      return;
    }
    thread.lastEventSeq = event.seq;
    thread.updatedAt = event.timestamp;
    thread.eventLog.push({
      seq: event.seq,
      timestamp: event.timestamp,
      type: event.type,
      summary: summarizeEvent(event),
      raw: event,
    });

    let assistantMsg = thread.messages.findLast((m) => m.role === "assistant");
    if (!assistantMsg) {
      assistantMsg = {
        id: `msg-a-${crypto.randomUUID().slice(0, 8)}`,
        role: "assistant",
        createdAt: event.timestamp,
        runId: event.runId,
        status: "streaming",
        blocks: [],
      };
      thread.messages.push(assistantMsg);
    }
    assistantMsg.runId = event.runId;

    switch (event.type) {
      case "run_started": {
        thread.activeRunId = event.runId;
        assistantMsg.status = "streaming";
        break;
      }
      case "reasoning_delta": {
        const existing = assistantMsg.blocks.find(
          (b) => b.type === "reasoning" && b.id === event.blockId,
        );
        if (existing && existing.type === "reasoning") {
          existing.content += event.delta;
        } else {
          assistantMsg.blocks.push({
            type: "reasoning",
            id: event.blockId,
            content: event.delta,
            status: "streaming",
          });
        }
        break;
      }
      case "reasoning_done": {
        const existing = assistantMsg.blocks.find(
          (b) => b.type === "reasoning" && b.id === event.blockId,
        );
        if (existing && existing.type === "reasoning") {
          existing.status = "done";
          existing.durationMs = event.durationMs;
        }
        break;
      }
      case "tool_call_start": {
        assistantMsg.blocks.push({
          type: "tool_call",
          id: event.blockId,
          toolName: event.toolName,
          summary: event.summary,
          input: event.input,
          status: "running",
        });
        break;
      }
      case "tool_call_end": {
        const existing = assistantMsg.blocks.find(
          (b) => b.type === "tool_call" && b.id === event.blockId,
        );
        if (existing && existing.type === "tool_call") {
          existing.status = event.status;
          existing.output = event.output;
          existing.durationMs = event.durationMs;
          if (event.artifactId) existing.artifactId = event.artifactId;
        }
        break;
      }
      case "approval_required": {
        assistantMsg.status = "awaiting_approval";
        assistantMsg.blocks.push({
          type: "approval",
          id: event.blockId,
          approvalId: event.approvalId,
          action: event.action,
          summary: event.summary,
          preview: event.preview,
          riskLevel: event.riskLevel,
          status: "pending",
        });
        break;
      }
      case "approval_resolved": {
        const existing = assistantMsg.blocks.find(
          (b) => b.type === "approval" && b.approvalId === event.approvalId,
        );
        if (existing && existing.type === "approval") {
          existing.status = event.decision === "approve" ? "approved" : "rejected";
          if (event.reason) existing.reason = event.reason;
        }
        assistantMsg.status = "streaming";
        break;
      }
      case "artifact_upsert": {
        thread.artifacts[event.artifact.id] = event.artifact;
        const hasRef = assistantMsg.blocks.some(
          (b) => b.type === "artifact_ref" && b.artifactId === event.artifact.id,
        );
        if (!hasRef) {
          assistantMsg.blocks.push({
            type: "artifact_ref",
            id: `blk-art-${event.artifact.id}`,
            artifactId: event.artifact.id,
            title: event.artifact.title,
            kind: event.artifact.kind,
          });
        }
        this.selectedArtifactId = event.artifact.id;
        break;
      }
      case "text_delta": {
        const existing = assistantMsg.blocks.find(
          (b) => b.type === "text" && b.id === event.blockId,
        );
        if (existing && existing.type === "text") {
          existing.markdown += event.delta;
        } else {
          assistantMsg.blocks.push({
            type: "text",
            id: event.blockId,
            markdown: event.delta,
          });
        }
        break;
      }
      case "run_completed": {
        assistantMsg.status = "done";
        thread.activeRunId = null;
        this.#persistThreads();
        break;
      }
      case "run_failed": {
        assistantMsg.status = "error";
        thread.activeRunId = null;
        assistantMsg.blocks.push({
          type: "text",
          id: `blk-err-${event.seq}`,
          markdown: t("agent.runFailed", { error: event.error }),
        });
        this.#persistThreads();
        break;
      }
      case "run_cancelled": {
        assistantMsg.status = "cancelled";
        thread.activeRunId = null;
        this.#persistThreads();
        break;
      }
    }
  }
}

export const [getWorkspaceContext, setWorkspaceContext] = createContext<WorkspaceStore>();
