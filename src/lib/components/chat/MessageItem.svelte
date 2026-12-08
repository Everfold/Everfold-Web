<script lang="ts">
  import { FileCode2, FileDiff, FileText, Globe, Terminal } from "@lucide/svelte";
  import type { ArtifactKind, Message } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";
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
      class="max-w-[85%] rounded-2xl border border-border bg-subtle px-4 py-2.5 text-[15px] leading-relaxed text-ink sm:max-w-[75%]"
    >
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
              class="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-left text-sm transition-colors hover:border-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:min-h-0"
            >
              <Icon class="h-4 w-4 shrink-0 text-brand" />
              <span class="min-w-0 truncate font-medium text-ink">{block.title}</span>
              <span class="shrink-0 font-mono text-[13px] text-ink-muted">{block.kind}</span>
            </button>
          </div>
        {:else if block.type === "text"}
          <MarkdownRenderer markdown={block.markdown} />
        {/if}
      {/each}
    </div>
  </article>
{/if}
