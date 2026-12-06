<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import ApprovalCard from "./ApprovalCard.svelte";
  import { expect, fn } from "storybook/test";

  const { Story } = preview.meta({
    component: ApprovalCard,
    tags: ["autodocs"],
    args: {
      onDecision: fn(),
    },
  });
</script>

<!-- Pending approval awaiting user decision -->
<Story
  name="Pending"
  args={{
    block: {
      type: "approval",
      id: "apr-blk-1",
      approvalId: "apr-1",
      action: "workspace.apply_patch",
      summary: "向 src/routes/events.rs 写入 SSE 保活补丁",
      preview: "新增 AfterSeqQuery 参数并启用 15s SSE KeepAlive 心跳",
      riskLevel: "medium",
      status: "pending",
    },
  }}
  play={async ({ canvas, userEvent, args }) => {
    const approveBtn = canvas.getByRole("button", { name: "批准执行" });
    await userEvent.click(approveBtn);
    await expect(args.onDecision).toHaveBeenCalledWith("apr-1", "approve", undefined);
  }}
/>

<!-- Approved immutable state -->
<Story
  name="Approved"
  args={{
    block: {
      type: "approval",
      id: "apr-blk-2",
      approvalId: "apr-2",
      action: "workspace.apply_patch",
      summary: "向 src/routes/events.rs 写入 SSE 保活补丁",
      preview: "新增 AfterSeqQuery 参数并启用 15s SSE KeepAlive 心跳",
      riskLevel: "medium",
      status: "approved",
    },
  }}
/>

<!-- Rejected immutable state with reason -->
<Story
  name="Rejected"
  args={{
    block: {
      type: "approval",
      id: "apr-blk-3",
      approvalId: "apr-3",
      action: "config.apply_diff",
      summary: "调整 prod worker 容器内存限额",
      preview: "memory limit: 2048M -> 4096M",
      riskLevel: "high",
      status: "rejected",
      reason: "发布窗口尚未开启，请先输出只读诊断报告",
    },
  }}
/>
