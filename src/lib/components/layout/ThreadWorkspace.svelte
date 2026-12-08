<script lang="ts">
  import { Archive, Menu, PanelRightClose, PanelRightOpen, RotateCcw } from "@lucide/svelte";
  import { LOOP_STATE_KEYS, loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { ExecutionMode, ReasoningEffort, SessionAttachment, Thread } from "#lib/agent/types";
  import {
    Conversation,
    ConversationContent,
    ConversationEmptyState,
    ConversationScrollButton,
  } from "#lib/components/ai-elements/conversation";
  import Composer from "#lib/components/chat/Composer.svelte";
  import MessageItem from "#lib/components/chat/MessageItem.svelte";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    thread: Thread;
    onOpenMobileMenu: () => void;
  }

  let { thread, onOpenMobileMenu }: Props = $props();
  const store = getWorkspaceContext();

  let model = $derived(store.getModel(thread.modelId));
  let isRunning = $derived(
    thread.activeRunId !== null &&
      (thread.loopState === "planning" || thread.loopState === "executing_action"),
  );
  let showLiveLoopStatus = $derived(
    thread.loopState === "planning" ||
      thread.loopState === "executing_action" ||
      thread.loopState === "paused" ||
      thread.loopState === "awaiting_input",
  );
  let artifactCount = $derived(Object.keys(thread.artifacts).length);
  let contextLabel = $derived(
    thread.runtimeContext.workspaceName
      ? `${thread.runtimeContext.nodeName} · ${thread.runtimeContext.workspaceName}`
      : thread.runtimeContext.nodeName,
  );
</script>

<div class="flex h-full min-w-0 flex-1 flex-col bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:h-13"
  >
    <div class="flex min-w-0 items-center gap-2.5">
      <button
        type="button"
        onclick={onOpenMobileMenu}
        class="-ml-2 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
        aria-label={t("home.openNav")}
      >
        <Menu class="h-4 w-4" />
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-sm font-semibold text-ink">{thread.title}</h1>
        <div class="flex items-center gap-1.5 text-[12px] text-ink-muted">
          <button
            type="button"
            onclick={() => store.openContext()}
            aria-label={t("chat.contextBadgeAria", { context: contextLabel })}
            class="cursor-pointer truncate rounded px-1 py-0.5 transition-colors hover:bg-subtle hover:text-ink"
          >
            {contextLabel}
          </button>
          {#if model}
            <span class="hidden font-mono sm:inline">· {model.displayName}</span>
          {/if}
        </div>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2.5">
      {#if showLiveLoopStatus}
        <span
          class="hidden items-center rounded-full border border-border bg-surface px-2.5 py-1 shadow-mini sm:inline-flex"
        >
          <StatusDot
            status={loopStateToSemanticStatus(thread.loopState)}
            showLabel
            label={t(LOOP_STATE_KEYS[thread.loopState])}
          />
        </span>
      {:else}
        <span
          class="hidden items-center rounded-full border border-border bg-surface px-2.5 py-1 shadow-mini sm:inline-flex"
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
      {/if}

      <Button
        variant="secondary"
        size="sm"
        onclick={() => {
          store.inspectorOpen = !store.inspectorOpen;
        }}
        aria-label={store.inspectorOpen
          ? t("chat.inspectorCloseAria")
          : t("chat.inspectorOpenAria")}
      >
        {#if store.inspectorOpen}
          <PanelRightClose class="h-4 w-4" />
        {:else}
          <PanelRightOpen class="h-4 w-4" />
        {/if}
        <span>
          {t("chat.inspector")}{#if artifactCount > 0}
            ({artifactCount}){/if}
        </span>
      </Button>
    </div>
  </header>

  <Conversation class="flex-1">
    <ConversationContent class="gap-2 p-0 px-4 py-6 sm:px-6">
      <div class="mx-auto w-full max-w-[740px] space-y-2">
        {#if thread.messages.length === 0}
          <ConversationEmptyState title={t("chat.emptyTitle")} description="" />
        {:else}
          {#each thread.messages as message (message.id)}
            <MessageItem
              {message}
              agentName={model?.displayName ?? thread.modelId}
              onApprove={(approvalId: string, decision: "approve" | "reject", reason?: string) =>
                void store.approveAction(thread.id, approvalId, decision, reason)}
              onOpenArtifact={(artifactId: string) => store.openArtifact(artifactId)}
            />
          {/each}
        {/if}
      </div>
    </ConversationContent>
    <ConversationScrollButton aria-label={t("chat.scrollToBottom")} />
  </Conversation>

  <div
    class="shrink-0 border-t border-border/70 bg-canvas px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:px-6"
  >
    <div class="mx-auto max-w-[740px]">
      {#if thread.isArchived}
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card"
        >
          <div class="flex items-center gap-2.5 text-sm text-ink-muted">
            <Archive class="h-4 w-4 shrink-0" />
            <span>{t("chat.archivedBanner")}</span>
          </div>
          <Button
            variant="default"
            size="sm"
            onclick={() => store.setThreadArchived(thread.id, false)}
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>{t("chat.restoreThread")}</span>
          </Button>
        </div>
      {:else}
        <Composer
          models={store.models}
          selectedModelId={thread.modelId}
          reasoningEffort={thread.reasoningEffort}
          mode={thread.mode}
          loopState={thread.loopState}
          {isRunning}
          onModelEffortChange={(mId: string, eff?: ReasoningEffort) =>
            store.updateThreadModel(thread.id, mId, eff)}
          onModeChange={(nextMode: ExecutionMode) => {
            thread.mode = nextMode;
          }}
          onSubmit={(prompt: string, chosenMode: ExecutionMode, atts?: SessionAttachment[]) =>
            void store.sendMessage(thread.id, prompt, chosenMode, atts)}
          onPause={() => void store.pauseActiveRun(thread.id)}
          onResume={(steeringMessage?: string, atts?: SessionAttachment[]) =>
            void store.resumeActiveRun(thread.id, steeringMessage, atts)}
          onStop={() => void store.cancelActiveRun(thread.id)}
        />
      {/if}
    </div>
  </div>
</div>
