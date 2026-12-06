<script lang="ts">
  import { FileCode2 } from "@lucide/svelte";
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

  interface Props {
    block: ToolCallBlockData;
    onOpenArtifact?: (artifactId: string) => void;
  }

  let { block, onOpenArtifact }: Props = $props();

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

<Tool class="my-2 rounded-lg border-border bg-surface">
  <ToolHeader type={headerLabel} state={toolState} />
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
