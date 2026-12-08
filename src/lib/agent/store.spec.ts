import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAgentEvent } from "./schemas";
import { WorkspaceStore } from "./store.svelte";

describe("WorkspaceStore & DemoAgentClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("validates AgentEvent JSON payloads and deduplicates monotonic seq numbers", () => {
    const valid = parseAgentEvent(
      JSON.stringify({
        type: "text_delta",
        seq: 1,
        runId: "run-1",
        timestamp: "2026-12-07T00:00:00Z",
        blockId: "blk-1",
        delta: "你好",
      }),
    );
    expect(valid).not.toBeNull();
    expect(parseAgentEvent("{not-json")).toBeNull();
    expect(parseAgentEvent(JSON.stringify({ type: "unknown_event" }))).toBeNull();

    const store = new WorkspaceStore();
    const thread = store.createThread({ title: "单元测试会话" });

    store.applyEvent(thread.id, {
      type: "run_started",
      seq: 1,
      runId: "run-test",
      timestamp: "2026-12-07T00:00:01Z",
      modelId: "model-claude-sonnet",
      nodeId: "node-authority-cloud",
    });
    store.applyEvent(thread.id, {
      type: "text_delta",
      seq: 2,
      runId: "run-test",
      timestamp: "2026-12-07T00:00:02Z",
      blockId: "blk-text",
      delta: "第一段",
    });
    store.applyEvent(thread.id, {
      type: "text_delta",
      seq: 2,
      runId: "run-test",
      timestamp: "2026-12-07T00:00:02Z",
      blockId: "blk-text",
      delta: "重复内容",
    });
    store.applyEvent(thread.id, {
      type: "run_completed",
      seq: 3,
      runId: "run-test",
      timestamp: "2026-12-07T00:00:03Z",
    });

    const updated = store.getThread(thread.id);
    expect(updated?.lastEventSeq).toBe(3);
    expect(updated?.loopState).toBe("completed");
    expect(updated?.messages).toHaveLength(1);
    const block = updated?.messages[0].blocks[0];
    expect(block?.type).toBe("text");
    if (block?.type === "text") {
      expect(block.markdown).toBe("第一段");
    }
  });

  it("handles full DemoAgentClient HITL approval and rejection flows", async () => {
    const store = new WorkspaceStore();
    const threadApprove = store.createThread();

    const runPromise = store.sendMessage(threadApprove.id, "审查 Rust Axum SSE 路由", "plan");

    await vi.waitFor(() => {
      expect(store.pendingApprovals.some((a) => a.threadId === threadApprove.id)).toBe(true);
    });

    const pending = store.pendingApprovals.find((a) => a.threadId === threadApprove.id);
    expect(pending).toBeDefined();
    if (!pending) return;

    await store.approveAction(threadApprove.id, pending.approval.approvalId, "approve");
    await runPromise;

    const doneThread = store.getThread(threadApprove.id);
    expect(doneThread?.activeRunId).toBeNull();
    expect(doneThread?.loopState).toBe("completed");
    expect(Object.keys(doneThread?.artifacts ?? {}).length).toBeGreaterThan(0);

    const threadReject = store.createThread();
    const rejectRun = store.sendMessage(threadReject.id, "排查容器内存升高", "plan");

    await vi.waitFor(() => {
      expect(store.pendingApprovals.some((a) => a.threadId === threadReject.id)).toBe(true);
    });

    const pendingReject = store.pendingApprovals.find((a) => a.threadId === threadReject.id);
    expect(pendingReject).toBeDefined();
    if (!pendingReject) return;

    await store.approveAction(
      threadReject.id,
      pendingReject.approval.approvalId,
      "reject",
      "当前窗口禁止修改配置",
    );
    await rejectRun;

    const rejectedThread = store.getThread(threadReject.id);
    const assistant = rejectedThread?.messages.findLast((m) => m.role === "assistant");
    const textBlock = assistant?.blocks.find((b) => b.type === "text");
    expect(textBlock?.type).toBe("text");
    if (textBlock?.type === "text") {
      expect(textBlock.markdown).toContain("当前窗口禁止修改配置");
    }
  });

  it("supports pausing an active loop and resuming with steering guidance", async () => {
    const store = new WorkspaceStore();
    const thread = store.createThread();

    const runPromise = store.sendMessage(thread.id, "长时分析 SSE 路由补丁", "auto");

    await vi.waitFor(() => {
      const live = store.getThread(thread.id);
      expect(live?.activeRunId).not.toBeNull();
      expect(live?.activeRunId).not.toBe("pending");
    });

    await store.pauseActiveRun(thread.id);
    expect(store.getThread(thread.id)?.loopState).toBe("paused");

    await store.resumeActiveRun(thread.id, "保留原有 API 接口兼容性");
    await runPromise;

    const completed = store.getThread(thread.id);
    expect(completed?.loopState).toBe("completed");
    const assistant = completed?.messages.findLast((m) => m.role === "assistant");
    const textBlock = assistant?.blocks.find((b) => b.type === "text");
    expect(textBlock?.type).toBe("text");
    if (textBlock?.type === "text") {
      expect(textBlock.markdown).toContain("保留原有 API 接口兼容性");
    }
  });

  it("manages pin, rename, archive with undo, and multi-facet session search", () => {
    const store = new WorkspaceStore();
    const activeSeed = store.getThread("seed-axum-gateway");
    expect(activeSeed?.isPinned).toBe(true);

    store.renameThread("seed-axum-gateway", "Axum SPA 路由规范");
    expect(store.getThread("seed-axum-gateway")?.title).toBe("Axum SPA 路由规范");

    store.setThreadArchived("seed-axum-gateway", true);
    expect(store.getThread("seed-axum-gateway")?.isArchived).toBe(true);
    expect(store.lastArchivedUndo?.threadId).toBe("seed-axum-gateway");

    const excludedHits = store.searchThreads("Axum", { includeArchived: false });
    expect(excludedHits.some((h) => h.thread.id === "seed-axum-gateway")).toBe(false);

    const includedHits = store.searchThreads("Axum", {
      includeArchived: true,
      nodeName: "Cloud Authority",
    });
    expect(includedHits.some((h) => h.thread.id === "seed-axum-gateway")).toBe(true);

    store.undoArchive();
    expect(store.getThread("seed-axum-gateway")?.isArchived).toBe(false);
    expect(store.lastArchivedUndo).toBeNull();

    const bodyHits = store.searchThreads("rust-embed", { includeArchived: false });
    expect(bodyHits).toHaveLength(1);
    expect(bodyHits[0].matchSource).toBe("message");
  });
});
