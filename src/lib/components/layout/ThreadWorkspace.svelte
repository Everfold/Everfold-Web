<script lang="ts">
  import { ArrowDown, Menu, PanelRightClose, PanelRightOpen } from "@lucide/svelte";
  import type { Attachment } from "svelte/attachments";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { ExecutionMode, Thread } from "#lib/agent/types";
  import Composer from "#lib/components/chat/Composer.svelte";
  import MessageItem from "#lib/components/chat/MessageItem.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";

  interface Props {
    thread: Thread;
    onOpenMobileMenu: () => void;
  }

  let { thread, onOpenMobileMenu }: Props = $props();
  const store = getWorkspaceContext();

  let pinnedToBottom = $state(true);
  let manualScrollBump = $state(0);

  let agent = $derived(store.getAgent(thread.agentId));
  let isRunning = $derived(thread.activeRunId !== null);
  let artifactCount = $derived(Object.keys(thread.artifacts).length);

  let streamFingerprint = $derived.by(() => {
    const last = thread.messages.at(-1);
    const blockSum = last
      ? last.blocks.reduce((acc, b) => {
          if (b.type === "text") return acc + b.markdown.length;
          if (b.type === "reasoning") return acc + b.content.length;
          return acc + 1;
        }, 0)
      : 0;
    return thread.messages.length * 10000 + blockSum + thread.lastEventSeq + manualScrollBump;
  });

  function smartScroll(fingerprint: number): Attachment<HTMLElement> {
    return (el) => {
      if (fingerprint >= 0 && pinnedToBottom) {
        el.scrollTop = el.scrollHeight;
      }
    };
  }

  function handleScroll(event: Event & { currentTarget: HTMLDivElement }) {
    const el = event.currentTarget;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    pinnedToBottom = distanceFromBottom < 80;
  }
</script>

<div class="flex min-w-0 flex-1 flex-col bg-canvas">
  <header
    class="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-xs"
  >
    <div class="flex min-w-0 items-center gap-2.5">
      <button
        type="button"
        onclick={onOpenMobileMenu}
        class="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
        aria-label="打开会话导航"
      >
        <Menu class="h-4 w-4" />
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-sm font-semibold text-ink">{thread.title}</h1>
        <div class="flex items-center gap-2 text-[13px] text-ink-muted">
          <span>{agent?.name ?? thread.agentId}</span>
          {#if agent}
            <span class="hidden font-mono sm:inline">· {agent.model}</span>
          {/if}
        </div>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2.5">
      <StatusDot
        status={store.connectionState === "connected"
          ? "success"
          : store.connectionState === "connecting"
            ? "running"
            : "error"}
        showLabel
        label={store.config.mode === "demo" ? "演示模式" : "远端后端"}
        class="hidden sm:inline-flex"
      />

      <Button
        variant="secondary"
        size="sm"
        onclick={() => {
          store.inspectorOpen = !store.inspectorOpen;
        }}
        aria-label={store.inspectorOpen ? "收起检查器" : "展开检查器"}
      >
        {#if store.inspectorOpen}
          <PanelRightClose class="h-4 w-4" />
        {:else}
          <PanelRightOpen class="h-4 w-4" />
        {/if}
        <span>
          检查器{#if artifactCount > 0}
            ({artifactCount}){/if}
        </span>
      </Button>
    </div>
  </header>

  <div class="relative flex-1 overflow-hidden">
    <div
      class="h-full overflow-y-auto px-4 py-6 sm:px-6"
      onscroll={handleScroll}
      {@attach smartScroll(streamFingerprint)}
    >
      <div class="mx-auto max-w-[760px] space-y-2">
        {#if thread.messages.length === 0}
          <div class="py-12 text-center">
            <p class="text-sm font-medium text-ink">会话已就绪</p>
            <p class="mt-1 text-[13px] text-ink-muted">
              在下方输入指令，{agent?.name ?? "Agent"} 将以流式输出推理、工具调用与 Artifact。
            </p>
          </div>
        {:else}
          {#each thread.messages as message (message.id)}
            <MessageItem
              {message}
              agentName={agent?.name ?? thread.agentId}
              onApprove={(approvalId: string, decision: "approve" | "reject", reason?: string) =>
                void store.approveAction(thread.id, approvalId, decision, reason)}
              onOpenArtifact={(artifactId: string) => store.openArtifact(artifactId)}
            />
          {/each}
        {/if}
      </div>
    </div>

    {#if !pinnedToBottom}
      <div class="pointer-events-none absolute right-0 bottom-4 left-0 flex justify-center">
        <button
          type="button"
          onclick={() => {
            pinnedToBottom = true;
            manualScrollBump += 1;
          }}
          class="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-elevated px-3.5 py-1.5 text-[13px] font-medium text-ink shadow-md transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ArrowDown class="h-3.5 w-3.5" />
          <span>回到底部</span>
        </button>
      </div>
    {/if}
  </div>

  <div class="shrink-0 border-t border-border/70 bg-canvas px-4 py-3 sm:px-6">
    <div class="mx-auto max-w-[760px]">
      <Composer
        mode={thread.mode}
        {isRunning}
        onModeChange={(nextMode: ExecutionMode) => {
          thread.mode = nextMode;
        }}
        onSubmit={(prompt: string, chosenMode: ExecutionMode) =>
          void store.sendMessage(thread.id, prompt, chosenMode)}
        onStop={() => void store.cancelActiveRun(thread.id)}
      />
    </div>
  </div>
</div>
