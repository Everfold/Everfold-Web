<script lang="ts">
  import { resolve } from "$app/paths";
  import { FolderGit2, Menu, Pin, RotateCcw, Search, Server, X } from "@lucide/svelte";
  import { LOOP_STATE_KEYS, loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { LoopState } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { Button } from "#lib/components/ui/button";
  import { BitsSelect } from "#lib/components/ui/select";
  import { Switch } from "#lib/components/ui/switch";
  import { t } from "#lib/i18n/index.svelte";

  const ALL_FILTER = "__all__";
  const store = getWorkspaceContext();
  const uid = $props.id();
  const archivedSwitchId = `${uid}-include-archived`;

  let query = $state("");
  let selectedWorkspace = $state<string>(ALL_FILTER);
  let selectedNode = $state<string>(ALL_FILTER);
  let selectedLoopState = $state<string>(ALL_FILTER);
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

  let workspaceOptions = $derived([
    { value: ALL_FILTER, label: `${t("search.filterWorkspace")}: ${t("search.filterAll")}` },
    ...availableWorkspaces.map((ws) => ({ value: ws, label: ws })),
  ]);

  let nodeOptions = $derived([
    { value: ALL_FILTER, label: `${t("search.filterNode")}: ${t("search.filterAll")}` },
    ...availableNodes.map((node) => ({ value: node, label: node })),
  ]);

  let stateOptions = $derived([
    { value: ALL_FILTER, label: `${t("search.filterState")}: ${t("search.filterAll")}` },
    ...filterableStates.map((st) => ({ value: st, label: t(LOOP_STATE_KEYS[st]) })),
  ]);

  let hasActiveFilters = $derived(
    selectedWorkspace !== ALL_FILTER ||
      selectedNode !== ALL_FILTER ||
      selectedLoopState !== ALL_FILTER ||
      includeArchived,
  );

  let hits = $derived(
    store.searchThreads(query, {
      workspaceName: selectedWorkspace === ALL_FILTER ? undefined : selectedWorkspace,
      nodeName: selectedNode === ALL_FILTER ? undefined : selectedNode,
      loopState: selectedLoopState === ALL_FILTER ? undefined : (selectedLoopState as LoopState),
      includeArchived,
    }),
  );

  function resetAll() {
    query = "";
    selectedWorkspace = ALL_FILTER;
    selectedNode = ALL_FILTER;
    selectedLoopState = ALL_FILTER;
    includeArchived = false;
  }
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
    <h1 class="text-sm font-semibold text-ink">{t("search.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-4xl space-y-5">
      <div class="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div class="relative flex items-center">
          <Search class="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted" />
          <input
            {@attach focusOnMount}
            type="search"
            bind:value={query}
            placeholder={t("search.placeholder")}
            aria-label={t("search.pageTitle")}
            class="h-11 w-full rounded-[10px] border border-border-strong/80 bg-canvas pr-10 pl-9 text-base text-ink shadow-mini-inset transition-colors placeholder:text-ink-muted focus:border-ink/40 focus:ring-2 focus:ring-ring focus:outline-none sm:h-10 sm:text-sm"
          />
          {#if query.length > 0}
            <button
              type="button"
              onclick={() => {
                query = "";
              }}
              aria-label={t("search.clearQuery")}
              class="absolute right-1.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X class="h-4 w-4" />
            </button>
          {/if}
        </div>

        <div class="flex flex-wrap items-center gap-2 text-[13px]">
          <BitsSelect
            items={workspaceOptions}
            value={selectedWorkspace}
            onValueChange={(next: string) => {
              selectedWorkspace = next;
            }}
            ariaLabel={t("search.filterWorkspace")}
          />

          <BitsSelect
            items={nodeOptions}
            value={selectedNode}
            onValueChange={(next: string) => {
              selectedNode = next;
            }}
            ariaLabel={t("search.filterNode")}
          />

          <BitsSelect
            items={stateOptions}
            value={selectedLoopState}
            onValueChange={(next: string) => {
              selectedLoopState = next;
            }}
            ariaLabel={t("search.filterState")}
          />

          <div class="inline-flex items-center gap-2 px-1.5 py-1">
            <Switch
              id={archivedSwitchId}
              checked={includeArchived}
              onCheckedChange={(checked: boolean) => {
                includeArchived = checked;
              }}
              class="h-5 w-9"
            />
            <label for={archivedSwitchId} class="cursor-pointer text-[13px] font-medium text-ink">
              {t("search.includeArchived")}
            </label>
          </div>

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
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-10 text-center shadow-card"
        >
          <span
            class="flex size-11 items-center justify-center rounded-xl border border-border bg-subtle/70 text-ink-muted shadow-mini-inset"
          >
            <Search class="h-5 w-5" />
          </span>
          <p class="mt-3 text-sm font-medium text-ink">{t("search.emptyTitle")}</p>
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
              class="block rounded-xl border border-border bg-surface p-4 shadow-card transition-all hover:border-border-strong hover:shadow-mini"
            >
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex min-w-0 flex-1 items-center gap-2">
                  {#if hit.thread.isPinned}
                    <Pin class="h-3.5 w-3.5 shrink-0 text-ink" />
                  {/if}
                  <span class="truncate text-sm font-semibold text-ink">{hit.thread.title}</span>
                  {#if hit.thread.isArchived}
                    <span
                      class="shrink-0 rounded-md border border-border bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-muted"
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
                  <span
                    class="mr-1.5 rounded-md border border-border bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink"
                  >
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
