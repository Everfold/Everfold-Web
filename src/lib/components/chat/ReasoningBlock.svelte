<script lang="ts">
  import {
    Reasoning,
    ReasoningContent,
    ReasoningTrigger,
  } from "#lib/components/ai-elements/reasoning";
  import type { ReasoningBlockData } from "#lib/agent/types";
  import { t } from "#lib/i18n/index.svelte";
  import { ChevronDown, Sparkles } from "@lucide/svelte";

  interface Props {
    block: ReasoningBlockData;
  }

  let { block }: Props = $props();

  let headerText = $derived(
    block.status === "streaming"
      ? t("chat.reasoningStreaming")
      : block.durationMs !== undefined
        ? t("chat.reasoningDone", { seconds: (block.durationMs / 1000).toFixed(2) })
        : t("chat.reasoningDoneShort"),
  );
</script>

<div class="my-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-card">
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
