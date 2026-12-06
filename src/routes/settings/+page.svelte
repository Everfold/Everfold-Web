<script lang="ts">
  import { Menu } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { HealthCheckResult } from "#lib/agent/client";
  import Button from "#lib/components/ui/Button.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { theme, type ThemePreference } from "#lib/theme.svelte";

  const store = getWorkspaceContext();

  let backendMode = $state<"demo" | "remote">(store.config.mode);
  let baseUrl = $state(store.config.baseUrl);
  let healthResult = $state<HealthCheckResult | null>(null);
  let checking = $state(false);
  let savedTip = $state(false);

  const themeOptions: { value: ThemePreference; label: string; hint: string }[] = [
    {
      value: "system",
      label: "跟随系统",
      hint: `当前系统为${theme.resolvedScheme === "dark" ? "深色" : "浅色"}`,
    },
    { value: "light", label: "浅色", hint: "固定使用高可读浅色纸面" },
    { value: "dark", label: "深色", hint: "固定使用低眩光炭墨深色" },
  ];

  async function saveAndTest(e: SubmitEvent) {
    e.preventDefault();
    checking = true;
    savedTip = false;
    try {
      await store.updateConfig({
        mode: backendMode,
        baseUrl: baseUrl.trim() || "/api/v1",
      });
      healthResult = await store.checkHealth();
      savedTip = true;
    } finally {
      checking = false;
    }
  }
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header class="flex h-13 shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4">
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
    <h1 class="text-sm font-semibold text-ink">工作台设置</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-6">
    <div class="mx-auto max-w-3xl space-y-8">
      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">外观主题</h2>
        <p class="mt-1 text-sm text-ink-muted">
          通过更新 <code class="font-mono text-[13px]">&lt;meta name="color-scheme"&gt;</code>
          与 CSS <code class="font-mono text-[13px]">light-dark()</code> 即时切换，无首屏闪烁。
        </p>

        <fieldset class="mt-4 grid gap-2.5 sm:grid-cols-3" aria-label="选择主题方案">
          <legend class="sr-only">外观主题方案</legend>
          {#each themeOptions as opt (opt.value)}
            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                theme.preference === opt.value
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="theme-preference"
                value={opt.value}
                checked={theme.preference === opt.value}
                onchange={() => theme.setPreference(opt.value)}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">{opt.label}</span>
              <span class="mt-1 text-[13px] text-ink-muted">{opt.hint}</span>
            </label>
          {/each}
        </fieldset>
      </section>

      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">Rust / Go 后端连接</h2>
        <p class="mt-1 text-sm text-ink-muted">
          构建产物为纯静态 SPA（<code class="font-mono text-[13px]">
            build/200.html
          </code>），可直接内嵌至 Rust Axum 或 Go HTTP 服务同源提供。
        </p>

        <form onsubmit={saveAndTest} class="mt-4 space-y-4">
          <fieldset class="grid gap-2.5 sm:grid-cols-2" aria-label="运行模式">
            <legend class="sr-only">后端运行模式</legend>
            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                backendMode === "demo"
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="backend-mode"
                value="demo"
                checked={backendMode === "demo"}
                onchange={() => {
                  backendMode = "demo";
                }}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">演示模式（本地模拟 Agent）</span>
              <span class="mt-1 text-[13px] text-ink-muted">
                无需启动后端即可完整体验流式输出与审批流
              </span>
            </label>

            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                backendMode === "remote"
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="backend-mode"
                value="remote"
                checked={backendMode === "remote"}
                onchange={() => {
                  backendMode = "remote";
                }}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">远端 Rust / Go 后端</span>
              <span class="mt-1 text-[13px] text-ink-muted">连接真实 REST + SSE 事件流接口</span>
            </label>
          </fieldset>

          <div>
            <label for="backend-base-url" class="block text-sm font-medium text-ink">
              API Base URL
            </label>
            <input
              id="backend-base-url"
              type="text"
              bind:value={baseUrl}
              placeholder="/api/v1"
              class="mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" disabled={checking}>
              {checking ? "检测中…" : "保存并测试连接"}
            </Button>

            {#if healthResult}
              <StatusDot
                status={healthResult.ok ? "success" : "error"}
                showLabel
                label={`${healthResult.message} (${healthResult.latencyMs}ms)`}
              />
            {:else if savedTip}
              <span class="text-[13px] text-ink-muted">配置已保存</span>
            {/if}
          </div>
        </form>

        <div class="mt-5 border-t border-border pt-4">
          <h3 class="text-sm font-semibold text-ink">后端接口契约</h3>
          <div class="mt-2 overflow-x-auto rounded-lg border border-border bg-code">
            <table class="w-full border-collapse text-left text-[13px]">
              <tbody class="divide-y divide-border font-mono">
                <tr>
                  <td class="px-3 py-2 text-accent">GET</td>
                  <td class="px-3 py-2 text-ink">/agents, /health</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">列出可用 Agent 及健康探针</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 text-accent">POST</td>
                  <td class="px-3 py-2 text-ink">/threads/:id/runs</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">提交输入并返回 run_id</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 text-accent">GET</td>
                  <td class="px-3 py-2 text-ink">/runs/:id/events?after_seq=0</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">
                    SSE 增量事件流（支持 Last-Event-ID）
                  </td>
                </tr>
                <tr>
                  <td class="px-3 py-2 text-accent">POST</td>
                  <td class="px-3 py-2 text-ink">/approvals/:id, /runs/:id/cancel</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">提交 HITL 审批决策或中止运行</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">本地工作区数据</h2>
        <p class="mt-1 text-sm text-ink-muted">清空当前浏览器中的会话记录并恢复初始示例。</p>
        <div class="mt-4">
          <Button variant="secondary" onclick={() => store.resetDemoData()}>重置演示数据</Button>
        </div>
      </section>
    </div>
  </div>
</main>
