<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { ArrowRight, Menu } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { ExecutionMode } from "#lib/agent/types";
  import Composer from "#lib/components/chat/Composer.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";

  const store = getWorkspaceContext();
  let mode = $state<ExecutionMode>("plan");

  const starterPrompts = [
    {
      title: "审查 Rust Axum SSE 路由并生成补丁",
      desc: "检查断线续传参数与反代 KeepAlive 心跳，输出最小 Diff",
      agentId: "everfold-coder",
    },
    {
      title: "排查生产容器内存升高并建议操作",
      desc: "采集 RSS 分配热点，在高危修改前触发人工审批",
      agentId: "everfold-ops",
    },
    {
      title: "生成一个交互式指标监控 HTML 卡片",
      desc: "采样 Gateway P95 延迟并在受限沙箱 iframe 中渲染预览",
      agentId: "everfold-analyst",
    },
  ];

  async function launchPrompt(prompt: string, chosenMode: ExecutionMode, agentId?: string) {
    const thread = store.createThread(agentId ?? store.selectedAgentId);
    await goto(resolve("/c/[threadId]", { threadId: thread.id }));
    void store.sendMessage(thread.id, prompt, chosenMode);
  }
</script>

<main class="flex min-w-0 flex-1 flex-col bg-canvas">
  <header
    class="flex h-13 shrink-0 items-center justify-between border-b border-border bg-surface/80 px-4"
  >
    <div class="flex items-center gap-2.5">
      <button
        type="button"
        onclick={() => {
          store.mobileSidebarOpen = true;
        }}
        class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
        aria-label="打开会话导航"
      >
        <Menu class="h-4 w-4" />
      </button>
      <span class="text-sm font-medium text-ink">新工作台会话</span>
    </div>

    <StatusDot
      status={store.connectionState === "connected"
        ? "success"
        : store.connectionState === "connecting"
          ? "running"
          : "error"}
      showLabel
      label={store.config.mode === "demo" ? "演示模式" : "远端后端"}
    />
  </header>

  <div class="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
    <div class="w-full max-w-[760px] space-y-6">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          今天想让 Agent 协助什么？
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-ink-muted">
          当前已连接 <span class="font-medium text-ink">{store.selectedAgent.name}</span>（<span
            class="font-mono"
          >
            {store.selectedAgent.model}
          </span>），支持流式推理、工具调用、人工审批与右侧 Artifact 沙箱预览。
        </p>
      </div>

      <Composer
        agents={store.agents}
        selectedAgentId={store.selectedAgentId}
        bind:mode
        onAgentChange={(id: string) => {
          store.selectedAgentId = id;
        }}
        onSubmit={(prompt: string, chosenMode: ExecutionMode) =>
          void launchPrompt(prompt, chosenMode)}
      />

      <div class="grid gap-3 sm:grid-cols-3">
        {#each starterPrompts as item (item.title)}
          <button
            type="button"
            onclick={() => void launchPrompt(item.title, "plan", item.agentId)}
            class="group flex cursor-pointer flex-col justify-between rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-border-strong hover:bg-subtle/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div>
              <div class="text-sm font-medium text-ink">{item.title}</div>
              <p class="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{item.desc}</p>
            </div>
            <div
              class="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent opacity-80 transition-opacity group-hover:opacity-100"
            >
              <span>运行示例</span>
              <ArrowRight class="h-3.5 w-3.5" />
            </div>
          </button>
        {/each}
      </div>
    </div>
  </div>
</main>
