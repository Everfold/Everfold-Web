<script lang="ts">
  import {
    Reasoning,
    ReasoningContent,
    ReasoningTrigger,
  } from "#lib/components/ai-elements/reasoning";
  import type { ReasoningBlockData } from "#lib/agent/types";
  import { ChevronDown, Sparkles } from "@lucide/svelte";

  interface Props {
    block: ReasoningBlockData;
  }

  let { block }: Props = $props();

  let headerText = $derived(
    block.status === "streaming"
      ? "正在推理…"
      : block.durationMs !== undefined
        ? `已完成推理 (${(block.durationMs / 1000).toFixed(2)}s)`
        : "已完成推理",
  );
</script>

<div class="my-2 rounded-lg border border-border bg-subtle/40 px-3 py-2">
  <Reasoning
    class="mb-0"
    isStreaming={block.status === "streaming"}
    defaultOpen={block.status === "streaming"}
    duration={block.durationMs !== undefined
      ? Math.max(1, Math.ceil(block.durationMs / 1000))
      : undefined}
  >
    <ReasoningTrigger class="justify-between text-[13px] font-medium text-ink-muted hover:text-ink">
      <span class="inline-flex items-center gap-2">
        <Sparkles
          class={[
            "h-3.5 w-3.5 shrink-0",
            block.status === "streaming" ? "animate-pulse text-status-thinking" : "text-ink-muted",
          ]}
        />
        <span>{headerText}</span>
      </span>
      <ChevronDown class="h-4 w-4 shrink-0" />
    </ReasoningTrigger>
    <ReasoningContent
      content={block.content}
      class="mt-2 border-t border-border pt-2.5 text-[13px] leading-relaxed text-ink-muted"
    />
  </Reasoning>
</div>
