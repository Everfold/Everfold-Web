<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { ArrowRight, Menu } from "@lucide/svelte";
  import { buildRuntimeContext, getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { ExecutionMode, ReasoningEffort, SessionAttachment } from "#lib/agent/types";
  import Composer from "#lib/components/chat/Composer.svelte";
  import ContextPickerPopover from "#lib/components/chat/ContextPickerPopover.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();
  let mode = $state<ExecutionMode>("plan");

  let contextLabel = $derived(
    store.selectedWorkspace
      ? `${store.selectedNode.name} · ${store.selectedWorkspace.name}`
      : store.selectedNode.name,
  );

  let starterPrompts = $derived([
    {
      id: "starter-1",
      title: t("home.starter1Title"),
      desc: t("home.starter1Desc"),
      nodeIndex: 0,
      workspaceIndex: 0,
    },
    {
      id: "starter-2",
      title: t("home.starter2Title"),
      desc: t("home.starter2Desc"),
      nodeIndex: 0,
      workspaceIndex: 1,
    },
    {
      id: "starter-3",
      title: t("home.starter3Title"),
      desc: t("home.starter3Desc"),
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
    class="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface/80 px-4 lg:h-13"
  >
    <div class="flex items-center gap-2.5">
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
      <span class="text-sm font-medium text-ink">{t("home.headerTitle")}</span>
    </div>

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
  </header>

  <div
    class="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6"
  >
    <div class="w-full max-w-[760px] space-y-6">
      <div class="space-y-3">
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
          <p class="mt-2 text-sm leading-relaxed text-ink-muted">
            {t("home.connectedDesc", {
              context: contextLabel,
              model: store.selectedModel.displayName,
            })}
          </p>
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
          <button
            type="button"
            onclick={() =>
              void launchPrompt(item.title, "plan", undefined, item.nodeIndex, item.workspaceIndex)}
            class="group flex cursor-pointer flex-col justify-between rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-border-strong hover:bg-subtle/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <div>
              <div class="text-sm font-medium text-ink">{item.title}</div>
              <p class="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{item.desc}</p>
            </div>
            <div
              class="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand opacity-80 transition-opacity group-hover:opacity-100"
            >
              <span>{t("home.runSample")}</span>
              <ArrowRight class="h-3.5 w-3.5" />
            </div>
          </button>
        {/each}
      </div>
    </div>
  </div>
</main>
