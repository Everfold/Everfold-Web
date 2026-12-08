import { createContext } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { t } from "#lib/i18n/index.svelte";
import {
  DEMO_MODELS,
  DEMO_NODES,
  DemoAgentClient,
  HttpAgentClient,
  type AgentClient,
} from "./client";
import { parseThreadList } from "./schemas";
import {
  nowIso,
  type AgentEvent,
  type ApprovalBlockData,
  type ConnectionState,
  type ExecutionMode,
  type Message,
  type ModelDescriptor,
  type NodeDescriptor,
  type ReasoningEffort,
  type SessionAttachment,
  type SessionMatchSource,
  type SessionRuntimeContext,
  type SessionSearchFilter,
  type SessionSearchHit,
  type Thread,
  type WorkspaceDescriptor,
} from "./types";

const THREADS_STORAGE_KEY = "everfold:threads:v2";

export interface PendingApprovalItem {
  threadId: string;
  threadTitle: string;
  modelId: string;
  nodeName: string;
  approval: ApprovalBlockData;
}

export interface CreateThreadOptions {
  title?: string;
  modelId?: string;
  reasoningEffort?: ReasoningEffort;
  runtimeContext?: SessionRuntimeContext;
}

export function buildRuntimeContext(
  node: NodeDescriptor,
  workspace?: WorkspaceDescriptor | null,
): SessionRuntimeContext {
  return {
    nodeId: node.id,
    nodeName: node.name,
    nodePlatform: node.platform,
    workspaceId: workspace?.id,
    workspaceName: workspace?.name ?? "",
    workspaceFileScope: workspace?.fileScope ?? "",
    workspacePermission: workspace?.permissionLevel,
    workspaceCapabilities: workspace ? [...workspace.capabilities] : [],
  };
}

function summarizeEvent(event: AgentEvent): string {
  switch (event.type) {
    case "run_started":
      return `Run 启动 (${event.modelId} @ ${event.nodeId})`;
    case "reasoning_delta":
      return "推理流输出";
    case "reasoning_done":
      return `推理完成 (${event.durationMs}ms)`;
    case "text_delta":
      return "正文流输出";
    case "tool_call_start":
      return `动作开始 ${event.toolName}${event.executedOn ? ` @ ${event.executedOn.nodeName}` : ""}`;
    case "tool_call_end":
      return `动作结束 (${event.status}, ${event.durationMs}ms)`;
    case "approval_required":
      return `请求人工审批: ${event.action}`;
    case "approval_resolved":
      return `审批结果: ${event.decision}`;
    case "artifact_upsert":
      return `更新 Artifact: ${event.artifact.title}`;
    case "run_paused":
      return "Loop 已暂停";
    case "run_resumed":
      return event.steeringMessage
        ? `Loop 携带引导继续: ${event.steeringMessage}`
        : "Loop 继续执行";
    case "run_completed":
      return "Run 完成";
    case "run_failed":
      return `Run 失败: ${event.error}`;
    case "run_cancelled":
      return "Run 已停止";
  }
}

export function createSeedThreads(): Thread[] {
  const now = "2026-12-08T10:10:00.000Z";
  const earlier = "2026-12-07T08:00:00.000Z";
  const artifactId = "art-seed-rust-gateway";
  const cloudNode = DEMO_NODES[0];
  const cloudWorkspace = cloudNode.workspaces[0];
  const workstationNode = DEMO_NODES[1];
  const sandboxWorkspace = workstationNode.workspaces[1];

  const mainThread: Thread = {
    id: "seed-axum-gateway",
    title: "Rust Axum 嵌入静态 SPA 路由设计",
    modelId: "model-claude-sonnet",
    reasoningEffort: "high",
    runtimeContext: buildRuntimeContext(cloudNode, cloudWorkspace),
    mode: "plan",
    loopState: "completed",
    isPinned: true,
    isArchived: false,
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
            actionKind: "mcp_call",
            executedOn: {
              nodeId: workstationNode.id,
              nodeName: workstationNode.name,
              platform: workstationNode.platform,
            },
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
        summary: "Run 启动 (model-claude-sonnet @ node-authority-cloud)",
        raw: {
          type: "run_started",
          seq: 1,
          runId: "run-seed-1",
          timestamp: now,
          modelId: "model-claude-sonnet",
          nodeId: "node-authority-cloud",
          workspaceId: "ws-cloud-everfold",
          reasoningEffort: "high",
        },
      },
      {
        seq: 2,
        timestamp: now,
        type: "tool_call_end",
        summary: "动作结束 (success, 42ms)",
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

  const archivedThread: Thread = {
    id: "seed-archived-ops",
    title: "Workstation 沙箱节点压测归档",
    modelId: "model-codex",
    reasoningEffort: "medium",
    runtimeContext: buildRuntimeContext(workstationNode, sandboxWorkspace),
    mode: "auto",
    loopState: "completed",
    isPinned: false,
    isArchived: true,
    createdAt: earlier,
    updatedAt: earlier,
    activeRunId: null,
    lastEventSeq: 2,
    artifacts: {},
    messages: [
      {
        id: "msg-arch-1",
        role: "user",
        createdAt: earlier,
        status: "done",
        blocks: [
          {
            type: "text",
            id: "blk-arch-u1",
            markdown: "在 Sandbox Lab 工作区运行一轮高并发 SSE 重连基线测试。",
          },
        ],
      },
      {
        id: "msg-arch-2",
        role: "assistant",
        createdAt: earlier,
        status: "done",
        runId: "run-arch-1",
        blocks: [
          {
            type: "text",
            id: "blk-arch-a1",
            markdown:
              "已在 **Workstation**（`/tmp/everfold-sandbox`）完成 500 并发 SSE 断线重连基线测试，P99 恢复延迟 19ms，零事件丢包。",
          },
        ],
      },
    ],
    eventLog: [],
  };

  return [mainThread, archivedThread];
}

function loadInitialThreads(): Thread[] {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(THREADS_STORAGE_KEY);
      if (raw) {
        const parsed = parseThreadList(raw);
        if (parsed) {
          return parsed.map((thread) => ({
            ...thread,
            activeRunId: null,
            loopState:
              thread.loopState === "planning" ||
              thread.loopState === "executing_action" ||
              thread.loopState === "paused" ||
              thread.loopState === "awaiting_input"
                ? "idle"
                : thread.loopState,
          }));
        }
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return createSeedThreads();
}

export class WorkspaceStore {
  nodes = $state<NodeDescriptor[]>(structuredClone(DEMO_NODES));
  models = $state<ModelDescriptor[]>(structuredClone(DEMO_MODELS));
  selectedModelId = $state<string>(DEMO_MODELS.find((m) => m.isDefault)?.id ?? DEMO_MODELS[0].id);
  selectedReasoningEffort = $state<ReasoningEffort | undefined>(
    (DEMO_MODELS.find((m) => m.isDefault) ?? DEMO_MODELS[0]).defaultEffort,
  );
  selectedNodeId = $state<string>(DEMO_NODES[0].id);
  selectedWorkspaceId = $state<string | undefined>(DEMO_NODES[0].workspaces[0]?.id);

  hostedMode = $state<"authority" | "demo">("demo");
  connectionState = $state<ConnectionState>("connected");
  threads = $state<Thread[]>(loadInitialThreads());

  inspectorOpen = $state<boolean>(false);
  inspectorTab = $state<"artifact" | "context" | "logs">("artifact");
  selectedArtifactId = $state<string | null>(null);
  mobileSidebarOpen = $state<boolean>(false);
  lastArchivedUndo = $state<{ threadId: string; title: string } | null>(null);

  #demoClient = new DemoAgentClient();
  #httpClient = new HttpAgentClient();
  #runAbortControllers = new SvelteMap<string, AbortController>();

  pendingApprovals = $derived.by<PendingApprovalItem[]>(() => {
    const items: PendingApprovalItem[] = [];
    for (const thread of this.threads) {
      if (thread.isArchived) continue;
      for (const msg of thread.messages) {
        for (const block of msg.blocks) {
          if (block.type === "approval" && block.status === "pending") {
            items.push({
              threadId: thread.id,
              threadTitle: thread.title,
              modelId: thread.modelId,
              nodeName: thread.runtimeContext.nodeName,
              approval: block,
            });
          }
        }
      }
    }
    return items;
  });

  archivedCount = $derived.by<number>(() => this.threads.filter((t) => t.isArchived).length);

  runningThreadsCount = $derived.by<number>(
    () =>
      this.threads.filter(
        (t) =>
          t.activeRunId !== null ||
          t.loopState === "planning" ||
          t.loopState === "executing_action" ||
          t.loopState === "paused",
      ).length,
  );

  selectedModel = $derived<ModelDescriptor>(
    this.models.find((m) => m.id === this.selectedModelId) ?? this.models[0],
  );

  selectedNode = $derived<NodeDescriptor>(
    this.nodes.find((n) => n.id === this.selectedNodeId) ?? this.nodes[0],
  );

  selectedWorkspace = $derived<WorkspaceDescriptor | undefined>(
    this.selectedNode.workspaces.find((w) => w.id === this.selectedWorkspaceId),
  );

  draftRuntimeContext = $derived<SessionRuntimeContext>(
    buildRuntimeContext(this.selectedNode, this.selectedWorkspace),
  );

  #getClient(): AgentClient {
    return this.hostedMode === "authority" ? this.#httpClient : this.#demoClient;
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

  getModel(modelId: string): ModelDescriptor | undefined {
    return this.models.find((m) => m.id === modelId);
  }

  selectDraftContext(nodeId: string, workspaceId?: string): void {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    this.selectedNodeId = node.id;
    this.selectedWorkspaceId = workspaceId;
  }

  selectDraftModel(modelId: string, effort?: ReasoningEffort): void {
    const model = this.getModel(modelId);
    if (!model) return;
    this.selectedModelId = model.id;
    if (effort && model.supportedEfforts.includes(effort)) {
      this.selectedReasoningEffort = effort;
    } else if (
      this.selectedReasoningEffort &&
      model.supportedEfforts.includes(this.selectedReasoningEffort)
    ) {
      // Keep compatible effort
    } else {
      this.selectedReasoningEffort = model.defaultEffort ?? model.supportedEfforts[0];
    }
  }

  updateThreadModel(threadId: string, modelId: string, effort?: ReasoningEffort): void {
    const thread = this.getThread(threadId);
    const model = this.getModel(modelId);
    if (!thread || !model) return;
    thread.modelId = model.id;
    if (effort && model.supportedEfforts.includes(effort)) {
      thread.reasoningEffort = effort;
    } else if (thread.reasoningEffort && model.supportedEfforts.includes(thread.reasoningEffort)) {
      // keep existing compatible effort
    } else {
      thread.reasoningEffort = model.defaultEffort ?? model.supportedEfforts[0];
    }
    this.#persistThreads();
  }

  createThread(options?: CreateThreadOptions): Thread {
    const now = nowIso();
    const model =
      (options?.modelId ? this.getModel(options.modelId) : undefined) ?? this.selectedModel;
    const effort =
      options?.reasoningEffort ??
      (model.id === this.selectedModelId ? this.selectedReasoningEffort : model.defaultEffort);
    const runtimeContext = options?.runtimeContext
      ? structuredClone(options.runtimeContext)
      : structuredClone(this.draftRuntimeContext);

    const thread: Thread = {
      id: `thr-${crypto.randomUUID().slice(0, 8)}`,
      title: options?.title ?? t("chat.defaultThreadTitle"),
      modelId: model.id,
      reasoningEffort: effort,
      runtimeContext,
      mode: "plan",
      loopState: "idle",
      isPinned: false,
      isArchived: false,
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

  setThreadPinned(threadId: string, pinned: boolean): void {
    const thread = this.getThread(threadId);
    if (!thread) return;
    thread.isPinned = pinned;
    this.#persistThreads();
  }

  renameThread(threadId: string, title: string): void {
    const trimmed = title.trim();
    const thread = this.getThread(threadId);
    if (!thread || !trimmed) return;
    thread.title = trimmed;
    thread.updatedAt = nowIso();
    this.#persistThreads();
  }

  setThreadArchived(threadId: string, archived: boolean): void {
    const thread = this.getThread(threadId);
    if (!thread) return;
    if (archived && thread.activeRunId) {
      void this.cancelActiveRun(threadId);
    }
    thread.isArchived = archived;
    if (archived) {
      thread.isPinned = false;
      this.lastArchivedUndo = { threadId: thread.id, title: thread.title };
    } else if (this.lastArchivedUndo?.threadId === threadId) {
      this.lastArchivedUndo = null;
    }
    this.#persistThreads();
  }

  undoArchive(): void {
    if (!this.lastArchivedUndo) return;
    const targetId = this.lastArchivedUndo.threadId;
    this.lastArchivedUndo = null;
    this.setThreadArchived(targetId, false);
  }

  dismissUndo(): void {
    this.lastArchivedUndo = null;
  }

  deleteThread(threadId: string): void {
    void this.cancelActiveRun(threadId);
    if (this.lastArchivedUndo?.threadId === threadId) {
      this.lastArchivedUndo = null;
    }
    this.threads = this.threads.filter((t) => t.id !== threadId);
    this.#persistThreads();
  }

  searchThreads(query: string, filter: SessionSearchFilter): SessionSearchHit[] {
    const normalizedQuery = query.trim().toLowerCase();
    const hits: SessionSearchHit[] = [];

    const ordered = [...this.threads].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    for (const thread of ordered) {
      if (!filter.includeArchived && thread.isArchived) continue;
      if (filter.workspaceName && thread.runtimeContext.workspaceName !== filter.workspaceName) {
        continue;
      }
      if (filter.nodeName && thread.runtimeContext.nodeName !== filter.nodeName) continue;
      if (filter.loopState && thread.loopState !== filter.loopState) continue;

      if (!normalizedQuery) {
        hits.push({ thread });
        continue;
      }

      const titleMatch = thread.title.toLowerCase().includes(normalizedQuery);
      const contextMatch =
        thread.runtimeContext.nodeName.toLowerCase().includes(normalizedQuery) ||
        thread.runtimeContext.workspaceName.toLowerCase().includes(normalizedQuery);

      let matchedSnippet: string | undefined;
      let matchSource: SessionMatchSource | undefined = titleMatch ? "title" : undefined;

      for (const msg of thread.messages) {
        for (const block of msg.blocks) {
          if (block.type === "text" && block.markdown.toLowerCase().includes(normalizedQuery)) {
            const idx = block.markdown.toLowerCase().indexOf(normalizedQuery);
            const start = Math.max(0, idx - 24);
            const end = Math.min(block.markdown.length, idx + normalizedQuery.length + 64);
            matchedSnippet =
              (start > 0 ? "…" : "") +
              block.markdown.slice(start, end).replaceAll("\n", " ") +
              (end < block.markdown.length ? "…" : "");
            if (!matchSource) matchSource = "message";
            break;
          }
        }
        if (matchedSnippet) break;
      }

      if (titleMatch || contextMatch || matchedSnippet) {
        hits.push({
          thread,
          matchedSnippet,
          matchSource,
        });
      }
    }

    return hits;
  }

  async bootstrapSameOrigin(): Promise<void> {
    this.connectionState = "connecting";
    const health = await this.#httpClient.healthCheck();
    if (health.ok) {
      try {
        const [nodes, models] = await Promise.all([
          this.#httpClient.listNodes(),
          this.#httpClient.listModels(),
        ]);
        if (nodes.length > 0) this.nodes = nodes;
        if (models.length > 0) this.models = models;
        this.hostedMode = "authority";
        this.connectionState = "connected";
        return;
      } catch {
        // Fall through to standalone demo runtime if backend routes are absent
      }
    }
    this.hostedMode = "demo";
    this.connectionState = "connected";
  }

  resetDemoData(): void {
    for (const ctrl of this.#runAbortControllers.values()) {
      ctrl.abort();
    }
    this.#runAbortControllers.clear();
    this.threads = createSeedThreads();
    this.selectedArtifactId = null;
    this.inspectorOpen = false;
    this.lastArchivedUndo = null;
    this.#persistThreads();
  }

  openArtifact(artifactId: string): void {
    this.selectedArtifactId = artifactId;
    this.inspectorTab = "artifact";
    this.inspectorOpen = true;
  }

  openContext(): void {
    this.inspectorTab = "context";
    this.inspectorOpen = true;
  }

  openLogs(): void {
    this.inspectorTab = "logs";
    this.inspectorOpen = true;
  }

  async sendMessage(
    threadId: string,
    prompt: string,
    mode: ExecutionMode,
    attachments: SessionAttachment[] = [],
  ): Promise<void> {
    const trimmed = prompt.trim();
    if (!trimmed && attachments.length === 0) return;

    const thread = this.getThread(threadId);
    if (!thread || thread.isArchived) return;

    if (thread.loopState === "paused" && thread.activeRunId) {
      await this.resumeActiveRun(threadId, trimmed, attachments);
      return;
    }

    if (thread.activeRunId) return;

    const now = nowIso();
    if (thread.messages.length === 0) {
      const baseTitle = trimmed || attachments[0]?.displayName || t("chat.defaultThreadTitle");
      thread.title = baseTitle.length > 28 ? `${baseTitle.slice(0, 28)}…` : baseTitle;
    }
    thread.mode = mode;
    thread.loopState = "planning";
    thread.updatedAt = now;
    thread.lastEventSeq = 0;

    const userMsg: Message = {
      id: `msg-u-${crypto.randomUUID().slice(0, 8)}`,
      role: "user",
      createdAt: now,
      status: "done",
      attachments: attachments.length > 0 ? structuredClone(attachments) : undefined,
      blocks: trimmed
        ? [
            {
              type: "text",
              id: `blk-u-${crypto.randomUUID().slice(0, 8)}`,
              markdown: trimmed,
            },
          ]
        : [],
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
        modelId: thread.modelId,
        reasoningEffort: thread.reasoningEffort,
        runtimeContext: thread.runtimeContext,
        mode,
        prompt: trimmed || attachments.map((a) => a.displayName).join(", "),
        attachments,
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
        if (thread.loopState === "planning" || thread.loopState === "executing_action") {
          thread.loopState = "completed";
        }
      }
      this.#persistThreads();
    } catch (err) {
      if (!controller.signal.aborted) {
        this.connectionState = "disconnected";
        thread.loopState = "failed";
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

  async pauseActiveRun(threadId: string): Promise<void> {
    const thread = this.getThread(threadId);
    if (!thread?.activeRunId || thread.activeRunId === "pending") return;
    await this.#getClient().pauseRun(thread.activeRunId);
    thread.loopState = "paused";
    const lastMsg = thread.messages.at(-1);
    if (lastMsg?.role === "assistant" && lastMsg.status === "streaming") {
      lastMsg.status = "paused";
    }
    this.#persistThreads();
  }

  async resumeActiveRun(
    threadId: string,
    steeringMessage?: string,
    attachments: SessionAttachment[] = [],
  ): Promise<void> {
    const thread = this.getThread(threadId);
    if (!thread?.activeRunId || thread.activeRunId === "pending") return;
    const trimmed = steeringMessage?.trim();
    if (trimmed || attachments.length > 0) {
      thread.messages.push({
        id: `msg-steer-${crypto.randomUUID().slice(0, 8)}`,
        role: "user",
        createdAt: nowIso(),
        status: "done",
        attachments: attachments.length > 0 ? structuredClone(attachments) : undefined,
        blocks: trimmed
          ? [
              {
                type: "text",
                id: `blk-steer-${crypto.randomUUID().slice(0, 8)}`,
                markdown: trimmed,
              },
            ]
          : [],
      });
    }
    await this.#getClient().resumeRun(thread.activeRunId, trimmed || undefined, attachments);
    thread.loopState = "executing_action";
    const assistantMsg = thread.messages.findLast((m) => m.role === "assistant");
    if (assistantMsg && assistantMsg.status === "paused") {
      assistantMsg.status = "streaming";
    }
    this.#persistThreads();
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
    thread.loopState = "executing_action";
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
      thread.loopState = "idle";
      const lastMsg = thread.messages.at(-1);
      if (
        lastMsg &&
        lastMsg.role === "assistant" &&
        (lastMsg.status === "streaming" ||
          lastMsg.status === "paused" ||
          lastMsg.status === "awaiting_approval")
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
        thread.loopState = "planning";
        assistantMsg.status = "streaming";
        break;
      }
      case "run_paused": {
        thread.loopState = "paused";
        assistantMsg.status = "paused";
        this.#persistThreads();
        break;
      }
      case "run_resumed": {
        thread.loopState = "executing_action";
        assistantMsg.status = "streaming";
        this.#persistThreads();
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
        thread.loopState = "executing_action";
        assistantMsg.blocks.push({
          type: "tool_call",
          id: event.blockId,
          toolName: event.toolName,
          summary: event.summary,
          actionKind: event.actionKind,
          executedOn: event.executedOn,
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
        thread.loopState = "awaiting_input";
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
        thread.loopState = "executing_action";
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
        thread.loopState = "completed";
        thread.activeRunId = null;
        this.#persistThreads();
        break;
      }
      case "run_failed": {
        assistantMsg.status = "error";
        thread.loopState = "failed";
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
        thread.loopState = "idle";
        thread.activeRunId = null;
        this.#persistThreads();
        break;
      }
    }
  }
}

export const [getWorkspaceContext, setWorkspaceContext] = createContext<WorkspaceStore>();
