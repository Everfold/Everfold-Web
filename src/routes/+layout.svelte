<script lang="ts">
  import { onMount } from "svelte";
  import "./layout.css";
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { RotateCcw, X } from "@lucide/svelte";
  import { Tooltip } from "bits-ui";
  import favicon from "#lib/assets/favicon.svg";
  import { WorkspaceStore, setWorkspaceContext } from "#lib/agent/store.svelte";
  import AppSidebar from "#lib/components/layout/AppSidebar.svelte";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";
  import "#lib/preferences.svelte";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  const store = new WorkspaceStore();
  setWorkspaceContext(store);

  onMount(() => {
    void store.bootstrapSameOrigin();
  });

  function handleNewThread() {
    const thread = store.createThread();
    void goto(resolve("/c/[threadId]", { threadId: thread.id }));
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      store.mobileSidebarOpen = false;
      void goto(resolve("/search"));
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<svelte:head>
  <link rel="icon" href={favicon} />
  <title>{t("app.title")}</title>
</svelte:head>

<Tooltip.Provider delayDuration={250}>
  <div class="relative flex h-dvh w-full overflow-hidden bg-canvas text-ink">
    <AppSidebar
      mobileOpen={store.mobileSidebarOpen}
      onCloseMobile={() => {
        store.mobileSidebarOpen = false;
      }}
      onNewThread={handleNewThread}
    />

    <div class="flex min-w-0 flex-1 overflow-hidden">
      {@render children()}
    </div>

    {#if store.lastArchivedUndo}
      <div
        role="status"
        aria-live="polite"
        class="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-border bg-elevated px-4 py-2.5 shadow-popover"
      >
        <span class="truncate text-sm text-ink">
          {t("sidebar.archivedUndoNotice", { title: store.lastArchivedUndo.title })}
        </span>
        <div class="flex shrink-0 items-center gap-1.5">
          <Button variant="secondary" size="sm" onclick={() => store.undoArchive()}>
            <RotateCcw class="h-3.5 w-3.5" />
            <span>{t("sidebar.undoArchive")}</span>
          </Button>
          <button
            type="button"
            onclick={() => store.dismissUndo()}
            aria-label={t("sidebar.dismissUndo")}
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>
    {/if}
  </div>
</Tooltip.Provider>
