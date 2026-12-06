<script lang="ts">
  import { ChevronDown, ChevronRight, FileCode2, Wrench } from "@lucide/svelte";
  import type { ToolCallBlockData } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import Button from "#lib/components/ui/Button.svelte";

  interface Props {
    block: ToolCallBlockData;
    onOpenArtifact?: (artifactId: string) => void;
  }

  let { block, onOpenArtifact }: Props = $props();
  let expanded = $state(false);

  let formattedInput = $derived(JSON.stringify(block.input, null, 2));
</script>

<div class="my-2 rounded-lg border border-border bg-surface">
  <button
    type="button"
    onclick={() => (expanded = !expanded)}
    aria-expanded={expanded}
    class="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-[13px] transition-colors hover:bg-subtle/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
  >
    <span class="flex min-w-0 items-center gap-2">
      <Wrench class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
      <span class="shrink-0 font-mono font-medium text-ink">{block.toolName}</span>
      <span class="truncate text-ink-muted">{block.summary}</span>
    </span>

    <span class="flex shrink-0 items-center gap-2.5">
      {#if block.durationMs !== undefined}
        <span class="font-mono text-[13px] text-ink-muted tabular-nums">{block.durationMs}ms</span>
      {/if}
      <StatusDot status={block.status} />
      {#if expanded}
        <ChevronDown class="h-4 w-4 text-ink-muted" />
      {:else}
        <ChevronRight class="h-4 w-4 text-ink-muted" />
      {/if}
    </span>
  </button>

  {#if expanded}
    <div class="space-y-2.5 border-t border-border bg-code/60 px-3 py-2.5 text-[13px]">
      <div>
        <div class="mb-1 text-[13px] font-medium text-ink-muted">输入参数</div>
        <pre
          class="overflow-x-auto rounded border border-border bg-code p-2.5 font-mono text-[13px] text-ink">{formattedInput}</pre>
      </div>

      {#if block.output}
        <div>
          <div class="mb-1 text-[13px] font-medium text-ink-muted">执行输出</div>
          <pre
            class="max-h-48 overflow-auto rounded border border-border bg-code p-2.5 font-mono text-[13px] text-ink">{block.output}</pre>
        </div>
      {/if}

      {#if block.artifactId && onOpenArtifact}
        <div class="pt-0.5">
          <Button
            size="sm"
            variant="secondary"
            onclick={() => {
              if (block.artifactId) onOpenArtifact(block.artifactId);
            }}
          >
            <FileCode2 class="h-3.5 w-3.5" />
            <span>在右侧查看 Artifact</span>
          </Button>
        </div>
      {/if}
    </div>
  {/if}
</div>
