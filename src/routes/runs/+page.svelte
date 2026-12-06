<script lang="ts">
  import { resolve } from "$app/paths";
  import { ArrowRight, Menu } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import ApprovalCard from "#lib/components/chat/ApprovalCard.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";

  const store = getWorkspaceContext();

  let recentThreads = $derived(
    [...store.threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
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
    <h1 class="text-sm font-semibold text-ink">运行历史与 HITL 审批队列</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-6">
    <div class="mx-auto max-w-4xl space-y-8">
      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-ink">
          待处理人工审批 ({store.pendingApprovals.length})
        </h2>

        {#if store.pendingApprovals.length === 0}
          <div class="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
            当前没有阻塞等待确认的 Agent 操作。
          </div>
        {:else}
          <div class="space-y-4">
            {#each store.pendingApprovals as item (item.approval.approvalId)}
              <div class="rounded-xl border border-border bg-surface p-4">
                <div
                  class="mb-2 flex items-center justify-between gap-2 text-[13px] text-ink-muted"
                >
                  <span>来自会话：<strong class="text-ink">{item.threadTitle}</strong></span>
                  <a
                    href={resolve("/c/[threadId]", { threadId: item.threadId })}
                    class="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    <span>打开会话</span>
                    <ArrowRight class="h-3.5 w-3.5" />
                  </a>
                </div>
                <ApprovalCard
                  block={item.approval}
                  onDecision={(
                    approvalId: string,
                    decision: "approve" | "reject",
                    reason?: string,
                  ) => void store.approveAction(item.threadId, approvalId, decision, reason)}
                />
              </div>
            {/each}
          </div>
        {/if}
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-ink">会话运行记录</h2>
        <div class="overflow-hidden rounded-xl border border-border bg-surface">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-border bg-subtle/60 text-[13px] text-ink-muted">
                <th class="px-4 py-2.5 font-medium">会话标题</th>
                <th class="px-4 py-2.5 font-medium">Agent</th>
                <th class="px-4 py-2.5 font-medium">状态</th>
                <th class="px-4 py-2.5 font-medium">事件序号</th>
                <th class="px-4 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              {#each recentThreads as thread (thread.id)}
                {@const isActive = thread.activeRunId !== null}
                <tr>
                  <td class="px-4 py-3 font-medium text-ink">{thread.title}</td>
                  <td class="px-4 py-3 font-mono text-[13px] text-ink-muted">{thread.agentId}</td>
                  <td class="px-4 py-3">
                    <StatusDot
                      status={isActive ? "running" : "success"}
                      showLabel
                      label={isActive ? "执行中" : "已同步"}
                    />
                  </td>
                  <td class="px-4 py-3 font-mono text-[13px] text-ink-muted tabular-nums">
                    #{thread.lastEventSeq}
                  </td>
                  <td class="px-4 py-3 text-right">
                    <a
                      href={resolve("/c/[threadId]", { threadId: thread.id })}
                      class="font-medium text-accent hover:underline"
                    >
                      查看详情
                    </a>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</main>
