<script lang="ts">
  import { resolve } from "$app/paths";
  import { ArrowRight, Menu } from "@lucide/svelte";
  import { LOOP_STATE_KEYS, loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import ApprovalCard from "#lib/components/chat/ApprovalCard.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();

  let recentThreads = $derived(
    [...store.threads]
      .filter((item) => !item.isArchived)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:h-13"
  >
    <button
      type="button"
      onclick={() => {
        store.mobileSidebarOpen = true;
      }}
      class="-ml-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label={t("home.openNav")}
    >
      <Menu class="h-4 w-4" />
    </button>
    <h1 class="text-sm font-semibold text-ink">{t("runs.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-5xl space-y-8">
      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-ink">
          {t("runs.pendingHeading", { count: store.pendingApprovals.length })}
        </h2>

        {#if store.pendingApprovals.length === 0}
          <div
            class="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted shadow-card"
          >
            {t("runs.noPending")}
          </div>
        {:else}
          <div class="space-y-4">
            {#each store.pendingApprovals as item (item.approval.approvalId)}
              <div class="rounded-xl border border-border bg-surface p-4 shadow-card">
                <div
                  class="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted"
                >
                  <span>
                    {t("runs.fromThread")}<strong class="text-ink">{item.threadTitle}</strong>
                    <span class="ml-2 font-mono text-[12px]">({item.nodeName})</span>
                  </span>
                  <a
                    href={resolve("/c/[threadId]", { threadId: item.threadId })}
                    class="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    <span>{t("runs.openThread")}</span>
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
        <h2 class="text-lg font-semibold text-ink">{t("runs.historyHeading")}</h2>

        <div class="space-y-2.5 md:hidden" data-testid="runs-mobile-list">
          {#each recentThreads as thread (thread.id)}
            {@const model = store.getModel(thread.modelId)}
            <article class="rounded-xl border border-border bg-surface p-4 shadow-card">
              <div class="flex items-start justify-between gap-3">
                <h3 class="min-w-0 text-sm font-medium text-ink">{thread.title}</h3>
                <StatusDot
                  status={loopStateToSemanticStatus(thread.loopState)}
                  showLabel
                  label={t(LOOP_STATE_KEYS[thread.loopState])}
                  class="shrink-0"
                />
              </div>
              <div class="mt-2 text-[13px] text-ink-muted">
                {thread.runtimeContext.nodeName}{#if thread.runtimeContext.workspaceName}
                  · {thread.runtimeContext.workspaceName}{/if}
              </div>
              <div
                class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[13px]"
              >
                <div class="flex items-center gap-3 font-mono text-ink-muted">
                  <span>{model?.displayName ?? thread.modelId}</span>
                  <span class="tabular-nums">#{thread.lastEventSeq}</span>
                </div>
                <a
                  href={resolve("/c/[threadId]", { threadId: thread.id })}
                  class="inline-flex min-h-10 items-center font-medium text-brand hover:underline"
                >
                  {t("runs.viewDetail")}
                </a>
              </div>
            </article>
          {/each}
        </div>

        <div
          class="hidden overflow-x-auto rounded-xl border border-border bg-surface shadow-card md:block"
        >
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-border bg-subtle/60 text-[13px] text-ink-muted">
                <th class="px-4 py-2.5 font-medium">{t("runs.colTitle")}</th>
                <th class="px-4 py-2.5 font-medium">{t("runs.colContext")}</th>
                <th class="px-4 py-2.5 font-medium">{t("runs.colModel")}</th>
                <th class="px-4 py-2.5 font-medium whitespace-nowrap">{t("runs.colStatus")}</th>
                <th class="px-4 py-2.5 font-medium whitespace-nowrap">{t("runs.colSeq")}</th>
                <th class="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                  {t("runs.colAction")}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              {#each recentThreads as thread (thread.id)}
                {@const model = store.getModel(thread.modelId)}
                <tr class="transition-colors hover:bg-subtle/40">
                  <td class="px-4 py-3 font-medium text-ink">{thread.title}</td>
                  <td class="px-4 py-3 text-[13px] text-ink-muted">
                    {thread.runtimeContext.nodeName}{#if thread.runtimeContext.workspaceName}
                      · {thread.runtimeContext.workspaceName}{/if}
                  </td>
                  <td class="px-4 py-3 font-mono text-[13px] text-ink-muted">
                    {model?.displayName ?? thread.modelId}
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap">
                    <StatusDot
                      status={loopStateToSemanticStatus(thread.loopState)}
                      showLabel
                      label={t(LOOP_STATE_KEYS[thread.loopState])}
                    />
                  </td>
                  <td
                    class="px-4 py-3 font-mono text-[13px] whitespace-nowrap text-ink-muted tabular-nums"
                  >
                    #{thread.lastEventSeq}
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <a
                      href={resolve("/c/[threadId]", { threadId: thread.id })}
                      class="font-medium text-brand hover:underline"
                    >
                      {t("runs.viewDetail")}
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
