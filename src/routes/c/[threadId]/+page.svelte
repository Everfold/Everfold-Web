<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import InspectorPanel from "#lib/components/layout/InspectorPanel.svelte";
  import ThreadWorkspace from "#lib/components/layout/ThreadWorkspace.svelte";

  const store = getWorkspaceContext();

  let thread = $derived(page.params.threadId ? store.getThread(page.params.threadId) : undefined);
</script>

{#if thread}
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
      onTabChange={(tab: "artifact" | "logs") => {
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
{:else}
  <main class="flex flex-1 flex-col items-center justify-center p-8 text-center">
    <h1 class="text-lg font-semibold text-ink">未找到该会话</h1>
    <p class="mt-1 text-sm text-ink-muted">该会话可能已被删除，或仅存在于其他终端的本地缓存中。</p>
    <a
      href={resolve("/")}
      class="mt-4 inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:bg-accent-hover"
    >
      返回工作台首页
    </a>
  </main>
{/if}
