<script lang="ts">
  import {
    ChevronDown,
    ChevronUp,
    FileCode2,
    FileDiff,
    FileText,
    Globe,
    Terminal,
  } from "@lucide/svelte";
  import type { ArtifactKind, Message } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";
  import { preferences } from "#lib/preferences.svelte";
  import ApprovalCard from "./ApprovalCard.svelte";
  import MarkdownRenderer from "./MarkdownRenderer.svelte";
  import ReasoningBlock from "./ReasoningBlock.svelte";
  import ToolCallCard from "./ToolCallCard.svelte";

  interface Props {
    message: Message;
    agentName?: string;
    onApprove: (approvalId: string, decision: "approve" | "reject", reason?: string) => void;
    onOpenArtifact: (artifactId: string) => void;
  }

  let { message, agentName = "Everfold Agent", onApprove, onOpenArtifact }: Props = $props();
  let expandedLongText = $state(false);

  const LONG_MESSAGE_CHARS = 900;
  const LONG_MESSAGE_LINES = 16;

  function isLongMarkdown(markdown: string): boolean {
    if (markdown.length > LONG_MESSAGE_CHARS) return true;
    return markdown.split("\n").length > LONG_MESSAGE_LINES;
  }

  const artifactIcons: Record<ArtifactKind, typeof FileCode2> = {
    code: FileCode2,
    diff: FileDiff,
    markdown: FileText,
    html: Globe,
    log: Terminal,
  };
</script>

{#if message.role === "user"}
  <div class="flex justify-end py-2">
    <div
      class="chat-scaled-text max-w-[85%] rounded-2xl border border-border bg-surface px-4 py-2.5 leading-relaxed text-ink shadow-card sm:max-w-[75%]"
    >
      {#if message.attachments?.length}
        <div class="mb-2 flex flex-wrap gap-1.5">
          {#each message.attachments as att (att.id)}
            <span
              class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-subtle/70 px-2 py-1 text-[12px] text-ink"
            >
              {#if att.previewUrl}
                <img
                  src={att.previewUrl}
                  alt={att.displayName}
                  class="h-4 w-4 shrink-0 rounded object-cover"
                />
              {:else}
                <FileText class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              {/if}
              <span class="truncate">{att.displayName}</span>
            </span>
          {/each}
        </div>
      {/if}

      {#each message.blocks as block (block.id)}
        {#if block.type === "text"}
          <p class="break-words whitespace-pre-wrap">{block.markdown}</p>
        {/if}
      {/each}
    </div>
  </div>
{:else}
  <article class="py-3" aria-label={t("chat.assistantReply", { model: agentName })}>
    <header class="mb-2 flex items-center gap-2.5 text-[13px] font-medium text-ink-muted">
      <span class="text-ink">{agentName}</span>
      {#if message.status === "streaming"}
        <StatusDot status="running" showLabel label={t("status.generating")} />
      {:else if message.status === "paused"}
        <StatusDot status="waiting" showLabel label={t("status.paused")} />
      {:else if message.status === "awaiting_approval"}
        <StatusDot status="waiting" showLabel label={t("status.awaitingConfirm")} />
      {:else if message.status === "error"}
        <StatusDot status="error" showLabel label={t("status.failed")} />
      {:else if message.status === "cancelled"}
        <StatusDot status="cancelled" showLabel label={t("status.stopped")} />
      {/if}
    </header>

    <div class="space-y-1">
      {#each message.blocks as block (block.id)}
        {#if block.type === "reasoning"}
          <ReasoningBlock {block} />
        {:else if block.type === "tool_call"}
          <ToolCallCard {block} {onOpenArtifact} />
        {:else if block.type === "approval"}
          <ApprovalCard {block} onDecision={onApprove} />
        {:else if block.type === "artifact_ref"}
          {@const Icon = artifactIcons[block.kind]}
          <div class="my-2">
            <button
              type="button"
              onclick={() => onOpenArtifact(block.artifactId)}
              class="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-left text-sm shadow-card transition-all hover:border-border-strong hover:shadow-mini focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.99] sm:min-h-0"
            >
              <Icon class="h-4 w-4 shrink-0 text-ink" />
              <span class="min-w-0 truncate font-medium text-ink">{block.title}</span>
              <span
                class="shrink-0 rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[12px] text-ink-muted"
              >
                {block.kind}
              </span>
            </button>
          </div>
        {:else if block.type === "text"}
          {@const collapsible =
            preferences.autoCollapseLongMessages &&
            message.status === "done" &&
            isLongMarkdown(block.markdown)}
          {#if collapsible && !expandedLongText}
            <div class="relative max-h-64 overflow-hidden">
              <MarkdownRenderer markdown={block.markdown} />
              <div
                class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-canvas to-transparent"
              ></div>
            </div>
            <button
              type="button"
              onclick={() => {
                expandedLongText = true;
              }}
              class="mt-1 inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-brand hover:underline"
            >
              <span>{t("chat.expandMessage")}</span>
              <ChevronDown class="h-3.5 w-3.5" />
            </button>
          {:else}
            <MarkdownRenderer markdown={block.markdown} />
            {#if collapsible}
              <button
                type="button"
                onclick={() => {
                  expandedLongText = false;
                }}
                class="mt-1 inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-brand hover:underline"
              >
                <span>{t("chat.collapseMessage")}</span>
                <ChevronUp class="h-3.5 w-3.5" />
              </button>
            {/if}
          {/if}
        {/if}
      {/each}
    </div>
  </article>
{/if}
