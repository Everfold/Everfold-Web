<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { Activity, Code2, LayoutGrid, Menu } from "@lucide/svelte";
  import { buildRuntimeContext, getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { ExecutionMode, ReasoningEffort, SessionAttachment } from "#lib/agent/types";
  import Composer from "#lib/components/chat/Composer.svelte";
  import ContextPickerPopover from "#lib/components/chat/ContextPickerPopover.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();
  let mode = $state<ExecutionMode>("plan");

  let starterPrompts = $derived([
    {
      id: "starter-1",
      title: t("home.starter1Title"),
      icon: Code2,
      nodeIndex: 0,
      workspaceIndex: 0,
    },
    {
      id: "starter-2",
      title: t("home.starter2Title"),
      icon: Activity,
      nodeIndex: 0,
      workspaceIndex: 1,
    },
    {
      id: "starter-3",
      title: t("home.starter3Title"),
      icon: LayoutGrid,
      nodeIndex: 1,
      workspaceIndex: 0,
    },
  ]);

  async function launchPrompt(
    prompt: string,
    chosenMode: ExecutionMode,
    attachments?: SessionAttachment[],
    nodeIndex?: number,
    workspaceIndex?: number,
  ) {
    const node =
      nodeIndex !== undefined ? (store.nodes[nodeIndex] ?? store.selectedNode) : undefined;
    const workspace =
      node && workspaceIndex !== undefined ? node.workspaces[workspaceIndex] : undefined;
    const thread = store.createThread(
      node ? { runtimeContext: buildRuntimeContext(node, workspace) } : undefined,
    );
    await goto(resolve("/c/[threadId]", { threadId: thread.id }));
    void store.sendMessage(thread.id, prompt, chosenMode, attachments);
  }
</script>

<main class="flex min-w-0 flex-1 flex-col bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:h-13"
  >
    <div class="flex items-center gap-2.5">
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
      <span class="text-sm font-medium text-ink">{t("home.headerTitle")}</span>
    </div>

    <span
      class="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-1 shadow-mini"
    >
      <StatusDot
        status={store.connectionState === "connected"
          ? "success"
          : store.connectionState === "connecting"
            ? "running"
            : "error"}
        showLabel
        label={store.hostedMode === "authority"
          ? t("status.authorityOnline")
          : t("status.demoPreview")}
      />
    </span>
  </header>

  <div
    class="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6"
  >
    <div class="w-full max-w-[740px] space-y-6">
      <div class="space-y-3.5">
        <ContextPickerPopover
          nodes={store.nodes}
          selectedNodeId={store.selectedNodeId}
          selectedWorkspaceId={store.selectedWorkspaceId}
          onSelect={(nodeId: string, workspaceId?: string) =>
            store.selectDraftContext(nodeId, workspaceId)}
        />

        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {t("home.greeting")}
          </h1>
        </div>
      </div>

      <Composer
        models={store.models}
        selectedModelId={store.selectedModelId}
        reasoningEffort={store.selectedReasoningEffort}
        bind:mode
        onModelEffortChange={(id: string, effort?: ReasoningEffort) => {
          store.selectDraftModel(id, effort);
        }}
        onSubmit={(prompt: string, chosenMode: ExecutionMode, atts?: SessionAttachment[]) =>
          void launchPrompt(prompt, chosenMode, atts)}
      />

      <div class="grid gap-3 sm:grid-cols-3">
        {#each starterPrompts as item (item.id)}
          {@const StarterIcon = item.icon}
          <button
            type="button"
            onclick={() =>
              void launchPrompt(item.title, "plan", undefined, item.nodeIndex, item.workspaceIndex)}
            class="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-3.5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-mini focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.99]"
          >
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-subtle/70 text-ink-muted"
              aria-hidden="true"
            >
              <StarterIcon class="h-4 w-4" />
            </span>
            <span class="text-sm font-medium text-ink">{item.title}</span>
          </button>
        {/each}
      </div>
    </div>
  </div>
</main>
