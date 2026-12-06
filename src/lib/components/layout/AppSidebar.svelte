<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { Activity, Bot, Plus, Settings, Trash2, X } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { SemanticStatus, Thread } from "#lib/agent/types";
  import Button from "#lib/components/ui/Button.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";

  interface Props {
    mobileOpen?: boolean;
    onCloseMobile?: () => void;
    onNewThread: () => void;
  }

  let { mobileOpen = false, onCloseMobile, onNewThread }: Props = $props();
  const store = getWorkspaceContext();

  function getThreadStatus(thread: Thread): SemanticStatus | null {
    if (thread.activeRunId) {
      const last = thread.messages.at(-1);
      if (last?.status === "awaiting_approval") return "waiting";
      return "running";
    }
    const hasPending = thread.messages.some((m) =>
      m.blocks.some((b) => b.type === "approval" && b.status === "pending"),
    );
    return hasPending ? "waiting" : null;
  }

  let sortedThreads = $derived(
    [...store.threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );

  let currentPath = $derived(page.url.pathname);
</script>

{#if mobileOpen}
  <button
    type="button"
    aria-label="关闭侧边栏"
    onclick={onCloseMobile}
    class="fixed inset-0 z-30 bg-black/40 lg:hidden"
  ></button>
{/if}

<aside
  class={[
    "fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0",
    mobileOpen ? "translate-x-0" : "-translate-x-full",
  ]}
  aria-label="工作台导航"
>
  <div class="flex items-center justify-between border-b border-border px-4 py-3.5">
    <a
      href={resolve("/")}
      onclick={onCloseMobile}
      class="flex items-center gap-2.5 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-6 w-6 shrink-0 text-accent"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
      </svg>
      <span class="text-base font-semibold tracking-tight">Everfold</span>
    </a>

    <button
      type="button"
      onclick={onCloseMobile}
      class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label="收起导航"
    >
      <X class="h-4 w-4" />
    </button>
  </div>

  <div class="p-3">
    <Button
      variant="primary"
      class="w-full justify-start"
      onclick={() => {
        onNewThread();
        onCloseMobile?.();
      }}
    >
      <Plus class="h-4 w-4" />
      <span>新建会话</span>
    </Button>
  </div>

  <div class="flex-1 overflow-y-auto px-2 pb-3">
    <div class="px-2 py-1.5 text-[13px] font-medium text-ink-muted">最近会话</div>

    {#if sortedThreads.length === 0}
      <p class="px-2 py-4 text-[13px] text-ink-muted">暂无历史会话</p>
    {:else}
      <ul class="space-y-0.5">
        {#each sortedThreads as thread (thread.id)}
          {@const href = resolve("/c/[threadId]", { threadId: thread.id })}
          {@const active = currentPath === href}
          {@const status = getThreadStatus(thread)}
          <li
            class={[
              "group flex items-center gap-1 rounded-lg pr-1 transition-colors",
              active ? "bg-subtle text-ink" : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
            ]}
          >
            <a
              {href}
              onclick={onCloseMobile}
              class="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {#if status}
                <StatusDot {status} />
              {/if}
              <span class="truncate">{thread.title}</span>
            </a>

            <button
              type="button"
              onclick={() => store.deleteThread(thread.id)}
              aria-label={`删除会话 ${thread.title}`}
              class="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded text-ink-muted opacity-0 transition-opacity group-hover:opacity-100 hover:bg-surface hover:text-status-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <nav class="border-t border-border p-2" aria-label="系统功能">
    <a
      href={resolve("/agents")}
      onclick={onCloseMobile}
      class={[
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        currentPath === resolve("/agents")
          ? "bg-subtle text-ink"
          : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
      ]}
    >
      <Bot class="h-4 w-4 shrink-0" />
      <span>Agent 目录</span>
    </a>

    <a
      href={resolve("/runs")}
      onclick={onCloseMobile}
      class={[
        "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        currentPath === resolve("/runs")
          ? "bg-subtle text-ink"
          : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
      ]}
    >
      <span class="flex items-center gap-2.5">
        <Activity class="h-4 w-4 shrink-0" />
        <span>运行与审批</span>
      </span>
      {#if store.pendingApprovals.length > 0}
        <span
          class="inline-flex min-w-5 items-center justify-center rounded-full bg-status-waiting px-1.5 py-0.5 text-[12px] font-semibold text-white tabular-nums"
        >
          {store.pendingApprovals.length}
        </span>
      {/if}
    </a>

    <a
      href={resolve("/settings")}
      onclick={onCloseMobile}
      class={[
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        currentPath === resolve("/settings")
          ? "bg-subtle text-ink"
          : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
      ]}
    >
      <Settings class="h-4 w-4 shrink-0" />
      <span>设置</span>
    </a>
  </nav>
</aside>
