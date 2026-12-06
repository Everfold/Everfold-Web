<script lang="ts">
  import { ChevronDown, ChevronRight, Sparkles } from "@lucide/svelte";
  import type { ReasoningBlockData } from "#lib/agent/types";

  interface Props {
    block: ReasoningBlockData;
  }

  let { block }: Props = $props();
  let expanded = $state(false);

  let headerText = $derived(
    block.status === "streaming"
      ? "正在推理…"
      : block.durationMs !== undefined
        ? `已完成推理 (${(block.durationMs / 1000).toFixed(2)}s)`
        : "已完成推理",
  );
</script>

<div class="my-2 rounded-lg border border-border bg-subtle/40">
  <button
    type="button"
    onclick={() => (expanded = !expanded)}
    aria-expanded={expanded}
    class="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-[13px] font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
  >
    <span class="inline-flex items-center gap-2">
      <Sparkles
        class={[
          "h-3.5 w-3.5 shrink-0",
          block.status === "streaming" ? "animate-pulse text-status-thinking" : "text-ink-muted",
        ]}
      />
      <span>{headerText}</span>
    </span>
    {#if expanded}
      <ChevronDown class="h-4 w-4 shrink-0" />
    {:else}
      <ChevronRight class="h-4 w-4 shrink-0" />
    {/if}
  </button>

  {#if expanded}
    <div class="border-t border-border px-3 py-2.5 text-[13px] leading-relaxed text-ink-muted">
      {block.content}
    </div>
  {/if}
</div>
