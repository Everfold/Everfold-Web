<script lang="ts">
  import type { SemanticStatus } from "#lib/agent/types";
  import { t, type MessageKey } from "#lib/i18n/index.svelte";

  interface Props {
    status: SemanticStatus;
    label?: string;
    showLabel?: boolean;
    class?: string;
  }

  let { status, label, showLabel = false, class: className = "" }: Props = $props();

  const statusKeys: Record<SemanticStatus, MessageKey> = {
    idle: "status.idle",
    thinking: "status.thinking",
    running: "status.running",
    waiting: "status.waiting",
    success: "status.success",
    error: "status.error",
    cancelled: "status.cancelled",
  };

  const dotColors: Record<SemanticStatus, string> = {
    idle: "bg-ink-muted/50",
    thinking: "bg-status-thinking animate-pulse",
    running: "bg-status-running animate-pulse",
    waiting: "bg-status-waiting",
    success: "bg-status-success",
    error: "bg-status-danger",
    cancelled: "bg-ink-muted",
  };

  let displayLabel = $derived(label ?? t(statusKeys[status]));
</script>

<span
  class={["inline-flex items-center gap-1.5 text-[13px] text-ink-muted", className]}
  aria-label={displayLabel}
>
  <span class={["inline-block h-2 w-2 shrink-0 rounded-full", dotColors[status]]} aria-hidden="true"
  ></span>
  {#if showLabel}
    <span>{displayLabel}</span>
  {/if}
</span>
