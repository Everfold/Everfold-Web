<script module lang="ts">
  export type SemanticStatus =
    "idle" | "thinking" | "running" | "waiting" | "success" | "error" | "cancelled";
</script>

<script lang="ts">
  interface Props {
    status: SemanticStatus;
    label?: string;
    showLabel?: boolean;
    class?: string;
  }

  let { status, label, showLabel = false, class: className = "" }: Props = $props();

  const defaultLabels: Record<SemanticStatus, string> = {
    idle: "空闲",
    thinking: "思考中",
    running: "执行中",
    waiting: "待审批",
    success: "已完成",
    error: "失败",
    cancelled: "已取消",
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

  let displayLabel = $derived(label ?? defaultLabels[status]);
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
