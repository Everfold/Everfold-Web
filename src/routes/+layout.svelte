<script lang="ts">
  import { onMount } from "svelte";
  import "./layout.css";
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import favicon from "#lib/assets/favicon.svg";
  import { WorkspaceStore, setWorkspaceContext } from "#lib/agent/store.svelte";
  import AppSidebar from "#lib/components/layout/AppSidebar.svelte";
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
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
  <title>{t("app.title")}</title>
</svelte:head>

<div class="flex h-dvh w-full overflow-hidden bg-canvas text-ink">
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
</div>
