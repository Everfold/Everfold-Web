<script lang="ts">
  import { CheckCircle2, ShieldAlert, XCircle } from "@lucide/svelte";
  import type { ApprovalBlockData } from "#lib/agent/types";
  import Button from "#lib/components/ui/Button.svelte";

  interface Props {
    block: ApprovalBlockData;
    onDecision: (approvalId: string, decision: "approve" | "reject", reason?: string) => void;
  }

  let { block, onDecision }: Props = $props();
  let reason = $state("");
  let submitting = $state(false);

  const reasonInputId = $derived(`approval-reason-${block.approvalId}`);

  const riskLabel: Record<ApprovalBlockData["riskLevel"], string> = {
    low: "低风险操作",
    medium: "中等风险操作",
    high: "高风险操作",
  };

  async function submit(decision: "approve" | "reject") {
    if (submitting || block.status !== "pending") return;
    submitting = true;
    try {
      await Promise.resolve(onDecision(block.approvalId, decision, reason.trim() || undefined));
    } finally {
      submitting = false;
    }
  }
</script>

<div
  class={[
    "my-3 rounded-xl border p-4",
    block.status === "pending"
      ? "border-status-waiting/60 bg-status-waiting/6"
      : "border-border bg-subtle/40",
  ]}
  role="region"
  aria-label={`人工审批请求: ${block.action}`}
>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-2 text-sm font-semibold text-ink">
      {#if block.status === "pending"}
        <ShieldAlert class="h-4 w-4 shrink-0 text-status-waiting" />
        <span>需要人工确认：{block.summary}</span>
      {:else if block.status === "approved"}
        <CheckCircle2 class="h-4 w-4 shrink-0 text-status-success" />
        <span>已批准：{block.summary}</span>
      {:else}
        <XCircle class="h-4 w-4 shrink-0 text-status-danger" />
        <span>已拒绝：{block.summary}</span>
      {/if}
    </div>

    <span class="font-mono text-[13px] text-ink-muted">
      {block.action} · {riskLabel[block.riskLevel]}
    </span>
  </div>

  <pre
    class="mt-2.5 overflow-x-auto rounded-lg border border-border bg-code px-3 py-2 font-mono text-[13px] text-ink">{block.preview}</pre>

  {#if block.status === "pending"}
    <div class="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <div class="flex-1">
        <label for={reasonInputId} class="sr-only">审批备注（可选）</label>
        <input
          id={reasonInputId}
          type="text"
          bind:value={reason}
          placeholder="可选：填写拒绝理由或执行约束…"
          class="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
      </div>
      <div class="flex items-center justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={submitting}
          onclick={() => submit("reject")}
        >
          拒绝
        </Button>
        <Button variant="primary" size="sm" disabled={submitting} onclick={() => submit("approve")}>
          批准执行
        </Button>
      </div>
    </div>
  {:else if block.reason}
    <p class="mt-2 text-[13px] text-ink-muted">备注：{block.reason}</p>
  {/if}
</div>
