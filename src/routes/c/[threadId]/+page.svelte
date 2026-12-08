<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { MediaQuery } from "svelte/reactivity";
  import { Pane, PaneGroup, PaneResizer } from "paneforge";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import InspectorPanel from "#lib/components/layout/InspectorPanel.svelte";
  import ThreadWorkspace from "#lib/components/layout/ThreadWorkspace.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();
  const isDesktop = new MediaQuery("(min-width: 1024px)");

  let thread = $derived(page.params.threadId ? store.getThread(page.params.threadId) : undefined);
</script>

{#if thread}
  {#if store.inspectorOpen && isDesktop.current}
    <PaneGroup direction="horizontal" autoSaveId="everfold-inspector-split" class="min-w-0 flex-1">
      <Pane defaultSize={64} minSize={40} class="flex min-w-0">
        <ThreadWorkspace
          {thread}
          onOpenMobileMenu={() => {
            store.mobileSidebarOpen = true;
          }}
        />
      </Pane>

      <PaneResizer
        aria-label={t("thread.resizeInspector")}
        class="w-1.5 shrink-0 cursor-col-resize bg-border/40 transition-colors hover:bg-brand/60 focus-visible:outline-2 focus-visible:outline-brand active:bg-brand"
      />

      <Pane defaultSize={36} minSize={24} maxSize={60} class="flex min-w-0">
        <InspectorPanel
          {thread}
          tab={store.inspectorTab}
          selectedArtifactId={store.selectedArtifactId}
          onTabChange={(tab: "artifact" | "context" | "logs") => {
            store.inspectorTab = tab;
          }}
          onSelectArtifact={(id: string) => {
            store.selectedArtifactId = id;
          }}
          onClose={() => {
            store.inspectorOpen = false;
          }}
        />
      </Pane>
    </PaneGroup>
  {:else}
    <ThreadWorkspace
      {thread}
      onOpenMobileMenu={() => {
        store.mobileSidebarOpen = true;
      }}
    />

    {#if store.inspectorOpen}
      <InspectorPanel
        {thread}
        tab={store.inspectorTab}
        selectedArtifactId={store.selectedArtifactId}
        onTabChange={(tab: "artifact" | "context" | "logs") => {
          store.inspectorTab = tab;
        }}
        onSelectArtifact={(id: string) => {
          store.selectedArtifactId = id;
        }}
        onClose={() => {
          store.inspectorOpen = false;
        }}
      />
    {/if}
  {/if}
{:else}
  <main class="flex flex-1 flex-col items-center justify-center p-8 text-center">
    <h1 class="text-lg font-semibold text-ink">{t("thread.notFoundTitle")}</h1>
    <p class="mt-1 text-sm text-ink-muted">{t("thread.notFoundDesc")}</p>
    <a
      href={resolve("/")}
      class="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-ink hover:bg-brand-hover"
    >
      {t("thread.backHome")}
    </a>
  </main>
{/if}
