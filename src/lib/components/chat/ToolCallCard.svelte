<script lang="ts">
  import { FileCode2, Server } from "@lucide/svelte";
  import { ACTION_KIND_KEYS } from "#lib/agent/labels";
  import type { ToolCallBlockData } from "#lib/agent/types";
  import {
    Tool,
    ToolContent,
    ToolHeader,
    ToolInput,
    ToolOutput,
  } from "#lib/components/ai-elements/tool";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";
  import { preferences } from "#lib/preferences.svelte";

  interface Props {
    block: ToolCallBlockData;
    onOpenArtifact?: (artifactId: string) => void;
  }

  let { block, onOpenArtifact }: Props = $props();
  let manualOpen = $state<boolean | null>(null);

  let isRunning = $derived(block.status === "running");
  let defaultOpen = $derived(
    isRunning ? preferences.expandRunningActionTraces : preferences.expandCompletedActionTraces,
  );
  let open = $derived(manualOpen ?? defaultOpen);

  let toolState = $derived(
    block.status === "running"
      ? ("input-available" as const)
      : block.status === "success"
        ? ("output-available" as const)
        : ("output-error" as const),
  );

  let headerLabel = $derived(
    block.summary ? `${block.toolName} · ${block.summary}` : block.toolName,
  );
</script>

<Tool
  {open}
  onOpenChange={(next: boolean) => {
    manualOpen = next;
  }}
  class="my-2 rounded-xl border-border bg-surface shadow-card"
>
  <ToolHeader type={headerLabel} state={toolState} />

  {#if block.actionKind || block.executedOn || block.durationMs !== undefined}
    <div
      class="flex flex-wrap items-center gap-2 border-t border-border/60 px-3 py-1.5 text-[12px] text-ink-muted"
    >
      {#if block.actionKind}
        <span
          class="rounded-md border border-border bg-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink"
        >
          {t(ACTION_KIND_KEYS[block.actionKind])}
        </span>
      {/if}
      {#if block.executedOn}
        <span
          class="inline-flex items-center gap-1 rounded-md border border-border/70 bg-subtle/60 px-2 py-0.5"
        >
          <Server class="h-3 w-3 shrink-0 text-ink" />
          <span>
            {t("chat.executedOn", {
              node: block.executedOn.nodeName,
              platform: block.executedOn.platform,
            })}
          </span>
        </span>
      {/if}
      {#if block.durationMs !== undefined}
        <span class="ml-auto font-mono tabular-nums">{block.durationMs}ms</span>
      {/if}
    </div>
  {/if}

  <ToolContent>
    <ToolInput input={block.input} />
    {#if block.output}
      <ToolOutput
        output={block.status === "error" ? undefined : block.output}
        errorText={block.status === "error" ? block.output : undefined}
      />
    {/if}
    {#if block.artifactId && onOpenArtifact}
      <div class="px-4 pb-4">
        <Button
          size="sm"
          variant="secondary"
          onclick={() => {
            if (block.artifactId) onOpenArtifact(block.artifactId);
          }}
        >
          <FileCode2 class="h-3.5 w-3.5" />
          <span>{t("chat.viewArtifactRight")}</span>
        </Button>
      </div>
    {/if}
  </ToolContent>
</Tool>
