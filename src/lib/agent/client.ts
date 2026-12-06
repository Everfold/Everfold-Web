import * as v from "valibot";
import { t } from "#lib/i18n/index.svelte";
import { parseAgentEvent, parseAgentList } from "./schemas";
import { streamSseEvents } from "./sse";
import type { AgentEvent, AgentProfile, Artifact, ExecutionMode } from "./types";

export interface StartRunParams {
  threadId: string;
  agentId: string;
  mode: ExecutionMode;
  prompt: string;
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
  message: string;
}

export interface AgentClient {
  listAgents(): Promise<AgentProfile[]>;
  healthCheck(): Promise<HealthCheckResult>;
  startRun(params: StartRunParams): Promise<{ runId: string }>;
  submitApproval(params: SubmitApprovalParams): Promise<void>;
  cancelRun(runId: string): Promise<void>;
}

const runCreatedSchema = v.object({
  run_id: v.string(),
});

export class HttpAgentClient implements AgentClient {
  #baseUrl: string;

  constructor(baseUrl: string) {
    this.#baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async listAgents(): Promise<AgentProfile[]> {
    const res = await fetch(`${this.#baseUrl}/agents`);
    if (!res.ok) {
      throw new Error(`获取 Agent 列表失败 (${res.status})`);
    }
    const data: unknown = await res.json();
    const parsed = parseAgentList(data);
    if (!parsed) {
      throw new Error("后端返回的 Agent 列表数据结构无效");
    }
    return parsed;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const start = performance.now();
    try {
      const res = await fetch(`${this.#baseUrl}/health`, {
        signal: AbortSignal.timeout(5000),
      });
      const latencyMs = Math.round(performance.now() - start);
      if (!res.ok) {
        return {
          ok: false,
          latencyMs,
          message: t("agent.healthRemoteError", { status: res.status }),
        };
      }
      return {
        ok: true,
        latencyMs,
        message: t("agent.healthRemoteOk"),
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: false,
        latencyMs,
        message: err instanceof Error ? err.message : t("agent.healthRemoteUnreachable"),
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
          agent_id: params.agentId,
          mode: params.mode,
          prompt: params.prompt,
        }),
        signal: params.signal,
      },
    );

    if (!res.ok) {
      throw new Error(`启动 Agent Run 失败 (${res.status})`);
    }

    const rawBody: unknown = await res.json();
    const parsed = v.safeParse(runCreatedSchema, rawBody);
    if (!parsed.success) {
      throw new Error("后端未返回有效的 run_id");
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
      throw new Error(`提交审批失败 (${res.status})`);
    }
  }

  async cancelRun(runId: string): Promise<void> {
    const res = await fetch(`${this.#baseUrl}/runs/${encodeURIComponent(runId)}/cancel`, {
      method: "POST",
    });
    if (!res.ok) {
      throw new Error(`取消运行失败 (${res.status})`);
    }
  }
}

export const DEMO_AGENTS: AgentProfile[] = [
  {
    id: "everfold-coder",
    name: "Everfold Coder",
    description: "专注 Rust / Go 后端与前端全栈工程的源码分析、补丁生成与测试验证 Agent。",
    model: "claude-sonnet-4.5",
    endpoint: "local://agents/coder",
    status: "online",
    tools: ["workspace.read", "workspace.grep", "workspace.apply_patch", "cargo.test"],
    mcpServers: [
      { name: "git-mcp", status: "connected", toolCount: 8 },
      { name: "rust-analyzer-mcp", status: "connected", toolCount: 5 },
    ],
  },
  {
    id: "everfold-ops",
    name: "Ops Sentinel",
    description: "面向生产容器、指标告警与日志排障的运维巡检 Agent，高危写入强制 HITL 审批。",
    model: "gpt-5.2-codex",
    endpoint: "local://agents/ops",
    status: "online",
    tools: ["cluster.inspect", "logs.query", "service.restart", "config.diff"],
    mcpServers: [
      { name: "prometheus-mcp", status: "connected", toolCount: 6 },
      { name: "k8s-readonly-mcp", status: "connected", toolCount: 9 },
    ],
  },
  {
    id: "everfold-analyst",
    name: "Doc & Data Analyst",
    description: "生成技术架构摘要、数据对比报表与交互式 HTML 可视化卡片。",
    model: "gemini-3-pro",
    endpoint: "local://agents/analyst",
    status: "online",
    tools: ["sql.query_ro", "doc.search", "artifact.render_html"],
    mcpServers: [{ name: "postgres-ro-mcp", status: "connected", toolCount: 4 }],
  },
];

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

function selectScenario(prompt: string, agentId: string, nowIso: string) {
  const lower = prompt.toLowerCase();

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
      inspectSummary: "采样最近 15 分钟 Gateway SSE 延迟与吞吐指标",
      inspectInput: { metric: "everfold_sse_ttfb_ms", window: "15m", quantile: 0.95 },
      inspectOutput: '{\n  "p95_ms": 142,\n  "active_streams": 38,\n  "error_rate": 0.006\n}',
      approvalAction: "artifact.write_html",
      approvalSummary: "生成沙箱预览 HTML 监控面板",
      approvalPreview: "写入 Artifact: Agent 运行延迟监控卡片 (在受限 iframe 中沙箱渲染)",
      riskLevel: "low" as const,
      writeTool: "artifact.render_html",
      writeSummary: "输出可交互指标卡片 Artifact",
      writeOutput: "Artifact 已生成并绑定至当前会话。",
      artifact,
      finalMarkdown: `已完成最近 15 分钟 Gateway 指标采样，并生成沙箱化的 **HTML 监控卡片**（点击右侧或下方引用卡片即可实时预览）：\n\n| 指标项 | 当前值 | 状态 |\n| :--- | :--- | :--- |\n| 首包延迟 (P95) | \`142 ms\` | 正常 |\n| 活跃 SSE 连接 | \`38\` | 正常 |\n| 工具执行成功率 | \`99.4%\` | 健康 |\n\n> 该 HTML 预览运行在 \`sandbox="allow-scripts"\` 隔离环境中，无法读取主站 Cookie 或存储。`,
    };
  }

  if (lower.includes("容器") || lower.includes("内存") || agentId === "everfold-ops") {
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
    inspectSummary: "检索 Rust Axum SSE 路由与 Last-Event-ID 处理",
    inspectInput: { pattern: "Sse::new", path: "src/routes" },
    inspectOutput: "src/routes/events.rs:24: Sse::new(stream) // 缺少 keep_alive 与 after_seq",
    approvalAction: "workspace.apply_patch",
    approvalSummary: "向 src/routes/events.rs 写入 SSE 保活与断点续传补丁",
    approvalPreview: "新增 AfterSeqQuery 参数并开启 15s SSE KeepAlive 心跳",
    riskLevel: "medium" as const,
    writeTool: "workspace.apply_patch",
    writeSummary: "应用 src/routes/events.rs 补丁并生成 Diff",
    writeOutput: "已更新 src/routes/events.rs，cargo check 通过。",
    artifact,
    finalMarkdown: `已完成对 SSE 事件流路由的检查，并生成了针对 \`src/routes/events.rs\` 的修复补丁。\n\n### 核心改动说明\n- **断点续传**：解析 \`after_seq\` 参数并从持久化 Event Log 指定序号恢复订阅。\n- **反代保活**：添加 15 秒间隔的 \`KeepAlive\` 心跳注释帧，避免 Nginx / Cloudflare 空闲断连。\n\n\`\`\`rust\nSse::new(stream).keep_alive(\n    KeepAlive::new().interval(Duration::from_secs(15)).text("keepalive"),\n)\n\`\`\`\n\n你可以在右侧检查器中查看完整的 **Diff 补丁** 与事件序号日志。`,
  };
}

export class DemoAgentClient implements AgentClient {
  #pendingApprovals = new Map<
    string,
    { resolve: (result: { decision: "approve" | "reject"; reason?: string }) => void }
  >();
  #activeControllers = new Map<string, AbortController>();

  listAgents(): Promise<AgentProfile[]> {
    return Promise.resolve(structuredClone(DEMO_AGENTS));
  }

  healthCheck(): Promise<HealthCheckResult> {
    return Promise.resolve({
      ok: true,
      latencyMs: 4,
      message: t("agent.healthDemoOk"),
    });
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
    const ctrl = this.#activeControllers.get(runId);
    if (ctrl) {
      ctrl.abort();
      this.#activeControllers.delete(runId);
    }
    return Promise.resolve();
  }

  async startRun(params: StartRunParams): Promise<{ runId: string }> {
    const runId = `run-${crypto.randomUUID().slice(0, 8)}`;
    const runController = new AbortController();
    this.#activeControllers.set(runId, runController);

    const onExternalAbort = () => runController.abort();
    params.signal.addEventListener("abort", onExternalAbort, { once: true });

    let seq = 0;
    const emit = (event: AgentEvent) => {
      params.onEvent(event);
    };
    const nextSeq = () => ++seq;
    const now = () => new Date().toISOString();

    const scenario = selectScenario(params.prompt, params.agentId, now());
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
        agentId: params.agentId,
      });

      await delay(60, runController.signal);

      emit({
        type: "reasoning_delta",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: reasoningId,
        delta: `正在以 ${params.mode.toUpperCase()} 模式分析任务意图，并检索只读上下文以验证前置条件。`,
      });

      await delay(80, runController.signal);

      emit({
        type: "reasoning_done",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: reasoningId,
        durationMs: 140,
      });

      emit({
        type: "tool_call_start",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: readToolId,
        toolName: scenario.inspectTool,
        summary: scenario.inspectSummary,
        input: scenario.inspectInput,
      });

      await delay(110, runController.signal);

      emit({
        type: "tool_call_end",
        seq: nextSeq(),
        runId,
        timestamp: now(),
        blockId: readToolId,
        status: "success",
        output: scenario.inspectOutput,
        durationMs: 110,
      });

      if (params.mode === "auto") {
        emit({
          type: "tool_call_start",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          toolName: scenario.writeTool,
          summary: scenario.writeSummary,
          input: { target: scenario.artifact.path ?? scenario.artifact.title },
        });
        await delay(90, runController.signal);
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
          scenario.finalMarkdown,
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
        emit({
          type: "tool_call_start",
          seq: nextSeq(),
          runId,
          timestamp: now(),
          blockId: writeToolId,
          toolName: scenario.writeTool,
          summary: scenario.writeSummary,
          input: { target: scenario.artifact.path ?? scenario.artifact.title },
        });

        await delay(90, runController.signal);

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
          scenario.finalMarkdown,
          textBlockId,
          runId,
          nextSeq,
          emit,
          runController.signal,
        );
      } else {
        const rejectText = `已按你的要求取消写入操作（\`${scenario.approvalAction}\`）${
          approvalDecision.reason ? `，原因：${approvalDecision.reason}` : ""
        }。\n\n只读排查结果已保留在上方工具调用记录中；如需调整方案，请补充约束后继续对话。`;
        await this.#streamMarkdown(
          rejectText,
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
      this.#activeControllers.delete(runId);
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
      await delay(22, signal);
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
