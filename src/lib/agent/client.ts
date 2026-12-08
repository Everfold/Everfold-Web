import * as v from "valibot";
import { parseAgentEvent, parseModelList, parseNodeList } from "./schemas";
import { streamSseEvents } from "./sse";
import type {
  AgentEvent,
  Artifact,
  ExecutionMode,
  ModelDescriptor,
  NodeAttribution,
  NodeDescriptor,
  ReasoningEffort,
  SessionAttachment,
  SessionRuntimeContext,
} from "./types";

export interface StartRunParams {
  threadId: string;
  modelId: string;
  reasoningEffort?: ReasoningEffort;
  runtimeContext: SessionRuntimeContext;
  mode: ExecutionMode;
  prompt: string;
  attachments?: SessionAttachment[];
  signal: AbortSignal;
  onEvent: (event: AgentEvent) => void;
}

export interface SubmitApprovalParams {
  approvalId: string;
  decision: "approve" | "reject";
  reason?: string;
}

export interface HealthCheckResult {
  ok: boolean;
  latencyMs: number;
  hostedMode: "authority" | "demo";
}

export interface AgentClient {
  listNodes(): Promise<NodeDescriptor[]>;
  listModels(): Promise<ModelDescriptor[]>;
  healthCheck(): Promise<HealthCheckResult>;
  startRun(params: StartRunParams): Promise<{ runId: string }>;
  pauseRun(runId: string): Promise<void>;
  resumeRun(
    runId: string,
    steeringMessage?: string,
    attachments?: SessionAttachment[],
  ): Promise<void>;
  submitApproval(params: SubmitApprovalParams): Promise<void>;
  cancelRun(runId: string): Promise<void>;
}

const runCreatedSchema = v.object({
  run_id: v.string(),
});

export const DEMO_NODES: NodeDescriptor[] = [
  {
    id: "node-authority-cloud",
    name: "Cloud Authority",
    platform: "Linux Server",
    roles: ["authority", "worker"],
    status: "online",
    capabilities: ["loop_host", "llm_gateway", "code_mode"],
    latencyMs: 28,
    workspaces: [
      {
        id: "ws-cloud-everfold",
        name: "Everfold-Web",
        fileScope: "/srv/repos/everfold-web",
        permissionLevel: "workspace_write",
        capabilities: ["file_edit", "mcp", "code_mode"],
        description: "主仓库源码读写与 MCP / CodeMode 构建验证区",
      },
      {
        id: "ws-cloud-infra",
        name: "Infra Ops",
        fileScope: "/srv/infra/cluster-ops",
        permissionLevel: "full_access",
        capabilities: ["shell", "file_edit", "mcp", "network"],
        description: "生产运维脚本、集群配置与外网探测权限",
      },
      {
        id: "ws-cloud-spec",
        name: "Spec Research",
        fileScope: "/srv/docs/specs",
        permissionLevel: "read_only",
        capabilities: ["mcp", "network"],
        description: "架构文档只读检索，禁止文件写入",
      },
    ],
  },
  {
    id: "node-worker-desktop",
    name: "Workstation",
    platform: "Linux Desktop",
    roles: ["worker"],
    status: "online",
    capabilities: ["tool_runtime", "mcp_bridge", "code_mode"],
    latencyMs: 14,
    workspaces: [
      {
        id: "ws-workstation-everfold",
        name: "Everfold-Web (Local)",
        fileScope: "/home/dev/Everfold-Web",
        permissionLevel: "full_access",
        capabilities: ["shell", "file_edit", "mcp", "code_mode", "network"],
        description: "开发工作站完整编译、测试与 Git 操作环境",
      },
      {
        id: "ws-workstation-sandbox",
        name: "Sandbox Lab",
        fileScope: "/tmp/everfold-sandbox",
        permissionLevel: "workspace_write",
        capabilities: ["shell", "code_mode"],
        description: "隔离沙箱目录，仅可读写临时实验文件",
      },
    ],
  },
  {
    id: "node-worker-edge",
    name: "Edge Pi 5",
    platform: "Linux ARM64",
    roles: ["worker"],
    status: "degraded",
    capabilities: ["loop_host", "tool_runtime", "mcp_bridge"],
    latencyMs: 64,
    workspaces: [
      {
        id: "ws-edge-homelab",
        name: "Home Lab",
        fileScope: "/opt/homelab/services",
        permissionLevel: "workspace_write",
        capabilities: ["shell", "file_edit", "network"],
        description: "边缘网关容器编排与服务配置目录",
      },
      {
        id: "ws-edge-sensors",
        name: "Sensor Logs",
        fileScope: "/var/log/sensors",
        permissionLevel: "read_only",
        capabilities: ["mcp"],
        description: "只读传感器日志归档区",
      },
    ],
  },
];

export const DEMO_MODELS: ModelDescriptor[] = [
  {
    id: "model-claude-sonnet",
    displayName: "Claude Sonnet 4.6",
    provider: "Anthropic",
    contextWindowLabel: "200K",
    hostNodeName: "Cloud Authority",
    capabilities: ["reasoning", "tool_use", "vision", "code_mode"],
    supportedEfforts: ["low", "medium", "high", "max"],
    defaultEffort: "high",
    isDefault: true,
  },
  {
    id: "model-gemini-pro",
    displayName: "Gemini 3 Pro",
    provider: "Google",
    contextWindowLabel: "1M",
    hostNodeName: "Cloud Authority",
    capabilities: ["reasoning", "tool_use", "vision"],
    supportedEfforts: ["low", "medium", "high"],
    defaultEffort: "medium",
  },
  {
    id: "model-codex",
    displayName: "GPT-5.3 Codex",
    provider: "OpenAI",
    contextWindowLabel: "400K",
    hostNodeName: "Workstation",
    capabilities: ["reasoning", "tool_use", "code_mode"],
    supportedEfforts: ["low", "medium", "high", "max"],
    defaultEffort: "high",
  },
  {
    id: "model-local-qwen",
    displayName: "Qwen3-8B",
    provider: "On-Device",
    contextWindowLabel: "32K",
    hostNodeName: "Edge Pi 5",
    capabilities: ["tool_use"],
    supportedEfforts: [],
  },
];

export class HttpAgentClient implements AgentClient {
  #baseUrl = "/api/v1";

  async listNodes(): Promise<NodeDescriptor[]> {
    const res = await fetch(`${this.#baseUrl}/nodes`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data: unknown = await res.json();
    const parsed = parseNodeList(data);
    if (!parsed) {
      throw new Error("Invalid node list payload");
    }
    return parsed;
  }

  async listModels(): Promise<ModelDescriptor[]> {
    const res = await fetch(`${this.#baseUrl}/models`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data: unknown = await res.json();
    const parsed = parseModelList(data);
    if (!parsed) {
      throw new Error("Invalid model list payload");
    }
    return parsed;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const start = performance.now();
    try {
      const res = await fetch(`${this.#baseUrl}/health`, {
        signal: AbortSignal.timeout(2500),
      });
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: res.ok,
        latencyMs,
        hostedMode: res.ok ? "authority" : "demo",
      };
    } catch {
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: false,
        latencyMs,
        hostedMode: "demo",
      };
    }
  }

  async startRun(params: StartRunParams): Promise<{ runId: string }> {
    const res = await fetch(
      `${this.#baseUrl}/threads/${encodeURIComponent(params.threadId)}/runs`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model_id: params.modelId,
          reasoning_effort: params.reasoningEffort,
          runtime_context: params.runtimeContext,
          mode: params.mode,
          prompt: params.prompt,
          attachments: params.attachments ?? [],
        }),
        signal: params.signal,
      },
    );

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const rawBody: unknown = await res.json();
    const parsed = v.safeParse(runCreatedSchema, rawBody);
    if (!parsed.success) {
      throw new Error("Missing run_id");
    }

    const runId = parsed.output.run_id;
    const eventsUrl = `${this.#baseUrl}/runs/${encodeURIComponent(runId)}/events`;

    await streamSseEvents(eventsUrl, {
      afterSeq: 0,
      signal: params.signal,
      onFrame: (frame) => {
        const event = parseAgentEvent(frame.data);
        if (event) {
          params.onEvent(event);
        }
      },
    });

    return { runId };
  }

  async pauseRun(runId: string): Promise<void> {
    const res = await fetch(`${this.#baseUrl}/runs/${encodeURIComponent(runId)}/pause`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }

  async resumeRun(
    runId: string,
    steeringMessage?: string,
    attachments?: SessionAttachment[],
  ): Promise<void> {
    const res = await fetch(`${this.#baseUrl}/runs/${encodeURIComponent(runId)}/resume`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        steering_message: steeringMessage,
        attachments: attachments ?? [],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }

  async submitApproval(params: SubmitApprovalParams): Promise<void> {
    const res = await fetch(`${this.#baseUrl}/approvals/${encodeURIComponent(params.approvalId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision: params.decision,
        reason: params.reason,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  }

  async cancelRun(runId: string): Promise<void> {
    const res = await fetch(`${this.#baseUrl}/runs/${encodeURIComponent(runId)}/cancel`, {
      method: "POST",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  }
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function attributionFromContext(ctx: SessionRuntimeContext): NodeAttribution {
  return {
    nodeId: ctx.nodeId,
    nodeName: ctx.nodeName,
    platform: ctx.nodePlatform,
  };
}

function selectScenario(prompt: string, runtimeContext: SessionRuntimeContext, nowIso: string) {
  const lower = prompt.toLowerCase();
  const primaryNode = attributionFromContext(runtimeContext);
  const cloudNode: NodeAttribution = {
    nodeId: "node-authority-cloud",
    nodeName: "Cloud Authority",
    platform: "Linux Server",
  };
  const workstationNode: NodeAttribution = {
    nodeId: "node-worker-desktop",
    nodeName: "Workstation",
    platform: "Linux Desktop",
  };

  if (lower.includes("html") || lower.includes("监控") || lower.includes("卡片")) {
    const artifact: Artifact = {
      id: `art-${crypto.randomUUID().slice(0, 8)}`,
      title: "Agent 运行延迟监控卡片",
      kind: "html",
      content: `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  body { margin: 0; padding: 20px; font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 14px; }
  .label { font-size: 12px; color: #94a3b8; }
  .val { font-size: 24px; font-weight: 700; margin-top: 6px; color: #2dd4bf; font-variant-numeric: tabular-nums; }
  .bar { height: 8px; background: #0f172a; border-radius: 99px; overflow: hidden; margin-top: 16px; }
  .fill { height: 100%; width: 78%; background: linear-gradient(90deg, #0f766e, #2dd4bf); }
</style>
</head>
<body>
  <h3 style="margin:0 0 14px;font-size:15px;">Everfold Agent Gateway P95 指标</h3>
  <div class="grid">
    <div class="card"><div class="label">首包延迟 (TTFB)</div><div class="val">142 ms</div></div>
    <div class="card"><div class="label">活跃 SSE 连接</div><div class="val">38</div></div>
    <div class="card"><div class="label">工具成功率</div><div class="val">99.4%</div></div>
  </div>
  <div class="bar"><div class="fill"></div></div>
</body>
</html>`,
      updatedAt: nowIso,
    };

    return {
      inspectTool: "prometheus.query_range",
      inspectKind: "mcp_call" as const,
      inspectNode: cloudNode,
      inspectSummary: "采样最近 15 分钟 Gateway SSE 延迟与吞吐指标",
      inspectInput: { metric: "everfold_sse_ttfb_ms", window: "15m", quantile: 0.95 },
      inspectOutput: '{\n  "p95_ms": 142,\n  "active_streams": 38,\n  "error_rate": 0.006\n}',
      approvalAction: "artifact.write_html",
      approvalSummary: "生成沙箱预览 HTML 监控面板",
      approvalPreview: "写入 Artifact: Agent 运行延迟监控卡片 (在受限 iframe 中沙箱渲染)",
      riskLevel: "low" as const,
      writeTool: "artifact.render_html",
      writeKind: "code_mode" as const,
      writeNode: primaryNode,
      writeSummary: "输出可交互指标卡片 Artifact",
      writeOutput: "Artifact 已生成并绑定至当前会话。",
      artifact,
      finalMarkdown: `已在节点 **${runtimeContext.nodeName}**（工作区 \`${runtimeContext.workspaceName || "Default"}\`）完成 Gateway 指标采样，并生成沙箱化的 **HTML 监控卡片**：\n\n| 指标项 | 当前值 | 状态 |\n| :--- | :--- | :--- |\n| 首包延迟 (P95) | \`142 ms\` | 正常 |\n| 活跃 SSE 连接 | \`38\` | 正常 |\n| 工具执行成功率 | \`99.4%\` | 健康 |\n\n> 该 HTML 预览运行在 \`sandbox="allow-scripts"\` 隔离环境中，无法读取主站 Cookie 或存储。`,
    };
  }

  if (
    lower.includes("容器") ||
    lower.includes("内存") ||
    runtimeContext.workspaceId === "ws-cloud-infra"
  ) {
    const artifact: Artifact = {
      id: `art-${crypto.randomUUID().slice(0, 8)}`,
      title: "worker-pool 内存限额调整建议",
      kind: "diff",
      path: "deploy/compose.worker.yaml",
      content: `@@ -14,7 +14,9 @@
   agent-worker:
     image: ghcr.io/everfold/agent-runtime:0.9.4
     environment:
-      - TOKIO_WORKER_THREADS=16
+      - TOKIO_WORKER_THREADS=8
+      - MALLOC_ARENA_MAX=2
     deploy:
       resources:
         limits:
-          memory: 2048M
+          memory: 4096M`,
      updatedAt: nowIso,
    };

    return {
      inspectTool: "cluster.inspect",
      inspectKind: "mcp_call" as const,
      inspectNode: primaryNode,
      inspectSummary: "检查 agent-worker 容器 RSS 内存与 Tokio 线程数",
      inspectInput: { service: "agent-worker", namespace: "prod" },
      inspectOutput:
        '{\n  "rss_mb": 1912,\n  "limit_mb": 2048,\n  "top_alloc": "pdf_ocr_buffer"\n}',
      approvalAction: "config.apply_diff",
      approvalSummary: "修改 deploy/compose.worker.yaml 内存配额与线程配置",
      approvalPreview:
        "MALLOC_ARENA_MAX=2, TOKIO_WORKER_THREADS: 16 -> 8, memory limit: 2048M -> 4096M",
      riskLevel: "high" as const,
      writeTool: "config.diff",
      writeKind: "tool_call" as const,
      writeNode: workstationNode,
      writeSummary: "生成 compose.worker.yaml 变更补丁",
      writeOutput: "Diff Artifact 已创建，等待运维窗口滚动发布。",
      artifact,
      finalMarkdown: `定位到 \`agent-worker\` 内存接近 \`2048M\` 上限的主要原因：\n\n1. 多线程下 glibc arena 碎片膨胀，建议固定 \`MALLOC_ARENA_MAX=2\`。\n2. OCR 并发解析缓冲区峰值过高，将 \`TOKIO_WORKER_THREADS\` 从 16 收敛至 8。\n\n已将完整补丁写入右侧 **Diff 视图**，确认无误后可执行滚动更新。`,
    };
  }

  const artifact: Artifact = {
    id: `art-${crypto.randomUUID().slice(0, 8)}`,
    title: "Axum SSE Keepalive 与断点续传补丁",
    kind: "diff",
    path: "src/routes/events.rs",
    content: `@@ -22,6 +22,12 @@
 pub async fn stream_run_events(
     Path(run_id): Path<String>,
+    Query(q): Query<AfterSeqQuery>,
     State(state): State<AppState>,
 ) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
-    let stream = state.bus.subscribe(&run_id, 0);
-    Sse::new(stream)
+    let stream = state.bus.subscribe(&run_id, q.after_seq.unwrap_or(0));
+    Sse::new(stream).keep_alive(
+        KeepAlive::new()
+            .interval(Duration::from_secs(15))
+            .text("keepalive"),
+    )
 }`,
    updatedAt: nowIso,
  };

  return {
    inspectTool: "workspace.grep",
    inspectKind: "mcp_call" as const,
    inspectNode: primaryNode,
    inspectSummary: "检索 Rust Axum SSE 路由与 Last-Event-ID 处理",
    inspectInput: {
      pattern: "Sse::new",
      scope: runtimeContext.workspaceFileScope || "src/routes",
    },
    inspectOutput: "src/routes/events.rs:24: Sse::new(stream) // 缺少 keep_alive 与 after_seq",
    approvalAction: "workspace.apply_patch",
    approvalSummary: "向 src/routes/events.rs 写入 SSE 保活与断点续传补丁",
    approvalPreview: "新增 AfterSeqQuery 参数并开启 15s SSE KeepAlive 心跳",
    riskLevel: "medium" as const,
    writeTool: "workspace.apply_patch",
    writeKind: "code_mode" as const,
    writeNode: workstationNode,
    writeSummary: "应用 src/routes/events.rs 补丁并生成 Diff",
    writeOutput: "已更新 src/routes/events.rs，cargo check 通过。",
    artifact,
    finalMarkdown: `已在 **${runtimeContext.nodeName}** 节点完成对 SSE 事件流路由的检查，并生成了针对 \`src/routes/events.rs\` 的修复补丁。\n\n### 核心改动说明\n- **断点续传**：解析 \`after_seq\` 参数并从持久化 Event Log 指定序号恢复订阅。\n- **反代保活**：添加 15 秒间隔的 \`KeepAlive\` 心跳注释帧，避免 Nginx / Cloudflare 空闲断连。\n\n\`\`\`rust\nSse::new(stream).keep_alive(\n    KeepAlive::new().interval(Duration::from_secs(15)).text("keepalive"),\n)\n\`\`\`\n\n你可以在右侧检查器中查看完整的 **Diff 补丁**、**运行上下文** 与事件序号日志。`,
  };
}

interface DemoRunControl {
  controller: AbortController;
  emit: (event: AgentEvent) => void;
  nextSeq: () => number;
  paused: boolean;
  resumeWaiter?: (steeringMessage?: string) => void;
  steeringNotes: string[];
}

export class DemoAgentClient implements AgentClient {
  #pendingApprovals = new Map<
    string,
    { resolve: (result: { decision: "approve" | "reject"; reason?: string }) => void }
  >();
  #runs = new Map<string, DemoRunControl>();

  listNodes(): Promise<NodeDescriptor[]> {
    return Promise.resolve(structuredClone(DEMO_NODES));
  }

  listModels(): Promise<ModelDescriptor[]> {
    return Promise.resolve(structuredClone(DEMO_MODELS));
  }

  healthCheck(): Promise<HealthCheckResult> {
    return Promise.resolve({
      ok: true,
      latencyMs: 4,
      hostedMode: "demo",
    });
  }

  pauseRun(runId: string): Promise<void> {
    const run = this.#runs.get(runId);
    if (run && !run.paused) {
      run.paused = true;
      run.emit({
        type: "run_paused",
        seq: run.nextSeq(),
        runId,
        timestamp: new Date().toISOString(),
      });
    }
    return Promise.resolve();
  }

  resumeRun(runId: string, steeringMessage?: string): Promise<void> {
    const run = this.#runs.get(runId);
    if (run && run.paused) {
      run.paused = false;
      const trimmed = steeringMessage?.trim();
      if (trimmed) {
        run.steeringNotes.push(trimmed);
      }
      run.emit({
        type: "run_resumed",
        seq: run.nextSeq(),
        runId,
        timestamp: new Date().toISOString(),
        steeringMessage: trimmed || undefined,
      });
      const waiter = run.resumeWaiter;
      run.resumeWaiter = undefined;
      waiter?.(trimmed || undefined);
    }
    return Promise.resolve();
  }

  submitApproval(params: SubmitApprovalParams): Promise<void> {
    const pending = this.#pendingApprovals.get(params.approvalId);
    if (pending) {
      this.#pendingApprovals.delete(params.approvalId);
      pending.resolve({ decision: params.decision, reason: params.reason });
    }
    return Promise.resolve();
  }

  cancelRun(runId: string): Promise<void> {
    const run = this.#runs.get(runId);
    if (run) {
      run.paused = false;
      run.resumeWaiter = undefined;
      run.controller.abort();
      this.#runs.delete(runId);
    }
    return Promise.resolve();
  }

  async #waitIfPaused(runId: string, signal: AbortSignal): Promise<void> {
    const run = this.#runs.get(runId);
    if (!run || !run.paused) return;
    await new Promise<void>((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const onAbort = () => {
        run.resumeWaiter = undefined;
        reject(new DOMException("Aborted", "AbortError"));
      };
      signal.addEventListener("abort", onAbort, { once: true });
      run.resumeWaiter = () => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      };
    });
  }

  async startRun(params: StartRunParams): Promise<{ runId: string }> {
    const runId = `run-${crypto.randomUUID().slice(0, 8)}`;
    const runController = new AbortController();

    let seq = 0;
    const emit = (event: AgentEvent) => {
      params.onEvent(event);
    };
    const nextSeq = () => ++seq;
    const now = () => new Date().toISOString();

    const runState: DemoRunControl = {
      controller: runController,
      emit,
      nextSeq,
      paused: false,
      steeringNotes: [],
    };
    this.#runs.set(runId, runState);

    const onExternalAbort = () => runController.abort();
    params.signal.addEventListener("abort", onExternalAbort, { once: true });

    const scenario = selectScenario(params.prompt, params.runtimeContext, now());
    const slowForPauseDemo =
      params.prompt.includes("长时") || params.prompt.toLowerCase().includes("pause-demo");
    const reasoningDelay = slowForPauseDemo ? 240 : 60;
    const inspectDelay = slowForPauseDemo ? 420 : 100;

    const reasoningId = `blk-reason-${runId}`;
    const readToolId = `blk-tool-read-${runId}`;
    const approvalBlockId = `blk-apr-${runId}`;
    const approvalId = `apr-${runId}`;
    const writeToolId = `blk-tool-write-${runId}`;
    const textBlockId = `blk-text-${runId}`;

    try {
      emit({
        type: "run_started",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        modelId: params.modelId,
        nodeId: params.runtimeContext.nodeId,
        workspaceId: params.runtimeContext.workspaceId,
        reasoningEffort: params.reasoningEffort,
      });

      await delay(reasoningDelay, runController.signal);
      await this.#waitIfPaused(runId, runController.signal);

      emit({
        type: "reasoning_delta",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: reasoningId,
        delta: `正在节点 ${params.runtimeContext.nodeName} (${params.mode.toUpperCase()} 模式) 上规划执行步骤，并校验工作区作用域 ${params.runtimeContext.workspaceFileScope || "/"}。`,
      });

      await delay(reasoningDelay, runController.signal);
      await this.#waitIfPaused(runId, runController.signal);

      emit({
        type: "reasoning_done",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: reasoningId,
        durationMs: reasoningDelay * 2,
      });

      emit({
        type: "tool_call_start",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: readToolId,
        toolName: scenario.inspectTool,
        summary: scenario.inspectSummary,
        actionKind: scenario.inspectKind,
        executedOn: scenario.inspectNode,
        input: scenario.inspectInput,
      });

      await delay(inspectDelay, runController.signal);
      await this.#waitIfPaused(runId, runController.signal);

      emit({
        type: "tool_call_end",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: readToolId,
        status: "success",
        output: scenario.inspectOutput,
        durationMs: inspectDelay,
      });

      const buildFinalText = (base: string) => {
        if (runState.steeringNotes.length === 0) return base;
        const notes = runState.steeringNotes.map((n) => `> **已应用暂停引导**：${n}`).join("\n");
        return `${notes}\n\n${base}`;
      };

      if (params.mode === "auto") {
        await this.#waitIfPaused(runId, runController.signal);
        emit({
          type: "tool_call_start",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          toolName: scenario.writeTool,
          summary: scenario.writeSummary,
          actionKind: scenario.writeKind,
          executedOn: scenario.writeNode,
          input: { target: scenario.artifact.path ?? scenario.artifact.title },
        });
        await delay(90, runController.signal);
        await this.#waitIfPaused(runId, runController.signal);
        emit({
          type: "artifact_upsert",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          artifact: scenario.artifact,
        });
        emit({
          type: "tool_call_end",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          status: "success",
          output: scenario.writeOutput,
          durationMs: 90,
          artifactId: scenario.artifact.id,
        });
        await this.#streamMarkdown(
          buildFinalText(scenario.finalMarkdown),
          textBlockId,
          runId,
          nextSeq,
          emit,
          runController.signal,
        );
        emit({ type: "run_completed", seq: nextSeq(), runId, timestamp: now() });
        return { runId };
      }

      emit({
        type: "approval_required",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: approvalBlockId,
        approvalId,
        action: scenario.approvalAction,
        summary: scenario.approvalSummary,
        preview: scenario.approvalPreview,
        riskLevel: scenario.riskLevel,
      });

      const approvalDecision = await new Promise<{
        decision: "approve" | "reject";
        reason?: string;
      }>((resolve, reject) => {
        this.#pendingApprovals.set(approvalId, { resolve });
        const onCancel = () => {
          this.#pendingApprovals.delete(approvalId);
          reject(new DOMException("Aborted", "AbortError"));
        };
        runController.signal.addEventListener("abort", onCancel, { once: true });
      });

      emit({
        type: "approval_resolved",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        approvalId,
        decision: approvalDecision.decision,
        reason: approvalDecision.reason,
      });

      if (approvalDecision.decision === "approve") {
        await this.#waitIfPaused(runId, runController.signal);
        emit({
          type: "tool_call_start",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          toolName: scenario.writeTool,
          summary: scenario.writeSummary,
          actionKind: scenario.writeKind,
          executedOn: scenario.writeNode,
          input: { target: scenario.artifact.path ?? scenario.artifact.title },
        });

        await delay(90, runController.signal);
        await this.#waitIfPaused(runId, runController.signal);

        emit({
          type: "artifact_upsert",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          artifact: scenario.artifact,
        });

        emit({
          type: "tool_call_end",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          status: "success",
          output: scenario.writeOutput,
          durationMs: 90,
          artifactId: scenario.artifact.id,
        });

        await this.#streamMarkdown(
          buildFinalText(scenario.finalMarkdown),
          textBlockId,
          runId,
          nextSeq,
          emit,
          runController.signal,
        );
      } else {
        const rejectText = `已按你的要求取消写入操作（\`${scenario.approvalAction}\`）${
          approvalDecision.reason ? `，原因：${approvalDecision.reason}` : ""
        }。\n\n只读排查结果已保留在上方动作轨迹中；如需调整方案，请补充约束后继续对话。`;
        await this.#streamMarkdown(
          buildFinalText(rejectText),
          textBlockId,
          runId,
          nextSeq,
          emit,
          runController.signal,
        );
      }

      emit({ type: "run_completed", seq: nextSeq(), runId, timestamp: now() });
      return { runId };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        emit({ type: "run_cancelled", seq: nextSeq(), runId, timestamp: now() });
        return { runId };
      }
      emit({
        type: "run_failed",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        error: err instanceof Error ? err.message : "未知执行错误",
      });
      return { runId };
    } finally {
      params.signal.removeEventListener("abort", onExternalAbort);
      this.#runs.delete(runId);
      this.#pendingApprovals.delete(approvalId);
    }
  }

  async #streamMarkdown(
    markdown: string,
    blockId: string,
    runId: string,
    nextSeq: () => number,
    emit: (event: AgentEvent) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const chunkSize = 48;
    for (let i = 0; i < markdown.length; i += chunkSize) {
      await delay(20, signal);
      await this.#waitIfPaused(runId, signal);
      emit({
        type: "text_delta",
        seq: nextSeq(),
        runId,
        timestamp: new Date().toISOString(),
        blockId,
        delta: markdown.slice(i, i + chunkSize),
      });
    }
  }
}
