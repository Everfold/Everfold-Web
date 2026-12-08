<script lang="ts">
  import { resolve } from "$app/paths";
  import { FolderGit2, Menu, Pin, RotateCcw, Search, Server, X } from "@lucide/svelte";
  import { LOOP_STATE_KEYS, loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { LoopState } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();

  let query = $state("");
  let selectedWorkspace = $state<string>("");
  let selectedNode = $state<string>("");
  let selectedLoopState = $state<LoopState | "">("");
  let includeArchived = $state(false);

  function focusOnMount(el: HTMLInputElement) {
    queueMicrotask(() => {
      el.focus();
    });
  }

  let availableWorkspaces = $derived.by(() => {
    const names: string[] = [];
    for (const thread of store.threads) {
      const ws = thread.runtimeContext.workspaceName;
      if (ws && !names.includes(ws)) names.push(ws);
    }
    return names;
  });

  let availableNodes = $derived.by(() => {
    const names: string[] = [];
    for (const thread of store.threads) {
      const node = thread.runtimeContext.nodeName;
      if (node && !names.includes(node)) names.push(node);
    }
    return names;
  });

  const filterableStates: LoopState[] = [
    "idle",
    "planning",
    "executing_action",
    "paused",
    "awaiting_input",
    "completed",
    "failed",
  ];

  let hasActiveFilters = $derived(
    selectedWorkspace !== "" || selectedNode !== "" || selectedLoopState !== "" || includeArchived,
  );

  let hits = $derived(
    store.searchThreads(query, {
      workspaceName: selectedWorkspace || undefined,
      nodeName: selectedNode || undefined,
      loopState: selectedLoopState || undefined,
      includeArchived,
    }),
  );

  function resetAll() {
    query = "";
    selectedWorkspace = "";
    selectedNode = "";
    selectedLoopState = "";
    includeArchived = false;
  }
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4 lg:h-13"
  >
    <button
      type="button"
      onclick={() => {
        store.mobileSidebarOpen = true;
      }}
      class="-ml-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label={t("home.openNav")}
    >
      <Menu class="h-4 w-4" />
    </button>
    <h1 class="text-sm font-semibold text-ink">{t("search.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-4xl space-y-5">
      <div class="space-y-3 rounded-xl border border-border bg-surface p-4">
        <div class="relative flex items-center">
          <Search class="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted" />
          <input
            {@attach focusOnMount}
            type="search"
            bind:value={query}
            placeholder={t("search.placeholder")}
            aria-label={t("search.pageTitle")}
            class="h-11 w-full rounded-lg border border-border bg-canvas pr-10 pl-9 text-base text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none sm:h-10 sm:text-sm"
          />
          {#if query.length > 0}
            <button
              type="button"
              onclick={() => {
                query = "";
              }}
              aria-label={t("search.clearQuery")}
              class="absolute right-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X class="h-4 w-4" />
            </button>
          {/if}
        </div>

        <div class="flex flex-wrap items-center gap-2.5 text-[13px]">
          <label class="flex items-center gap-1.5 text-ink-muted">
            <span>{t("search.filterWorkspace")}</span>
            <select
              bind:value={selectedWorkspace}
              aria-label={t("search.filterWorkspace")}
              class="h-9 rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2 text-base text-ink focus:border-brand focus:outline-none sm:h-8 sm:text-[13px]"
            >
              <option value="">{t("search.filterAll")}</option>
              {#each availableWorkspaces as ws (ws)}
                <option value={ws}>{ws}</option>
              {/each}
            </select>
          </label>

          <label class="flex items-center gap-1.5 text-ink-muted">
            <span>{t("search.filterNode")}</span>
            <select
              bind:value={selectedNode}
              aria-label={t("search.filterNode")}
              class="h-9 rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2 text-base text-ink focus:border-brand focus:outline-none sm:h-8 sm:text-[13px]"
            >
              <option value="">{t("search.filterAll")}</option>
              {#each availableNodes as node (node)}
                <option value={node}>{node}</option>
              {/each}
            </select>
          </label>

          <label class="flex items-center gap-1.5 text-ink-muted">
            <span>{t("search.filterState")}</span>
            <select
              bind:value={selectedLoopState}
              aria-label={t("search.filterState")}
              class="h-9 rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2 text-base text-ink focus:border-brand focus:outline-none sm:h-8 sm:text-[13px]"
            >
              <option value="">{t("search.filterAll")}</option>
              {#each filterableStates as st (st)}
                <option value={st}>{t(LOOP_STATE_KEYS[st])}</option>
              {/each}
            </select>
          </label>

          <label class="inline-flex cursor-pointer items-center gap-1.5 px-1.5 py-1 text-ink">
            <input
              type="checkbox"
              bind:checked={includeArchived}
              class="h-4 w-4 rounded border-border text-brand focus:ring-brand"
            />
            <span>{t("search.includeArchived")}</span>
          </label>

          {#if query || hasActiveFilters}
            <Button variant="ghost" size="sm" onclick={resetAll}>
              <RotateCcw class="h-3.5 w-3.5" />
              <span>{t("search.resetFilters")}</span>
            </Button>
          {/if}
        </div>
      </div>

      <div class="text-[13px] font-medium text-ink-muted">
        {query || hasActiveFilters
          ? t("search.resultCount", { count: hits.length })
          : t("search.recentHeader", { count: hits.length })}
      </div>

      {#if hits.length === 0}
        <div
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-10 text-center"
        >
          <Search class="h-8 w-8 text-ink-muted/60" />
          <p class="mt-3 text-sm font-medium text-ink">{t("search.emptyTitle")}</p>
          <p class="mt-1 text-[13px] text-ink-muted">{t("search.emptySubtitle")}</p>
          {#if query || hasActiveFilters}
            <Button variant="secondary" size="sm" class="mt-4" onclick={resetAll}>
              {t("search.resetFilters")}
            </Button>
          {/if}
        </div>
      {:else}
        <div class="space-y-2.5">
          {#each hits as hit (hit.thread.id)}
            <a
              href={resolve("/c/[threadId]", { threadId: hit.thread.id })}
              class="block rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-subtle/40"
            >
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex min-w-0 flex-1 items-center gap-2">
                  {#if hit.thread.isPinned}
                    <Pin class="h-3.5 w-3.5 shrink-0 text-brand" />
                  {/if}
                  <span class="truncate text-sm font-semibold text-ink">{hit.thread.title}</span>
                  {#if hit.thread.isArchived}
                    <span
                      class="shrink-0 rounded border border-border bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-muted"
                    >
                      {t("search.archivedTag")}
                    </span>
                  {/if}
                </div>

                <StatusDot
                  status={loopStateToSemanticStatus(hit.thread.loopState)}
                  showLabel
                  label={t(LOOP_STATE_KEYS[hit.thread.loopState])}
                  class="shrink-0"
                />
              </div>

              {#if hit.matchedSnippet}
                <p class="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
                  <span class="mr-1.5 rounded bg-brand-soft px-1.5 py-0.5 text-[11px] text-brand">
                    {hit.matchSource === "title"
                      ? t("search.matchedInTitle")
                      : t("search.matchedInBody")}
                  </span>
                  {hit.matchedSnippet}
                </p>
              {/if}

              <div class="mt-2.5 flex flex-wrap items-center gap-3 text-[12px] text-ink-muted">
                <span class="inline-flex items-center gap-1">
                  <Server class="h-3.5 w-3.5" />
                  <span>{hit.thread.runtimeContext.nodeName}</span>
                </span>
                {#if hit.thread.runtimeContext.workspaceName}
                  <span class="inline-flex items-center gap-1">
                    <FolderGit2 class="h-3.5 w-3.5" />
                    <span>{hit.thread.runtimeContext.workspaceName}</span>
                  </span>
                {/if}
              </div>
            </a>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</main>
