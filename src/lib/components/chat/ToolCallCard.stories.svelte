<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import ToolCallCard from "./ToolCallCard.svelte";
  import { expect, fn } from "storybook/test";

  const { Story } = preview.meta({
    component: ToolCallCard,
    tags: ["autodocs"],
    args: {
      onOpenArtifact: fn(),
    },
  });
</script>

<!-- Running tool call -->
<Story
  name="Running"
  args={{
    block: {
      type: "tool_call",
      id: "tc-run",
      toolName: "cluster.inspect",
      summary: "检查 prod 命名空间容器 RSS 内存",
      input: { namespace: "prod", service: "agent-worker" },
      status: "running",
    },
  }}
/>

<!-- Successful tool call with expandable details and Artifact button -->
<Story
  name="Success"
  args={{
    block: {
      type: "tool_call",
      id: "tc-ok",
      toolName: "workspace.apply_patch",
      summary: "应用 src/routes/events.rs 保活补丁",
      actionKind: "code_mode",
      executedOn: {
        nodeId: "node-worker-desktop",
        nodeName: "Workstation",
        platform: "Linux Desktop",
      },
      input: { path: "src/routes/events.rs" },
      output: "patched 1 file, cargo check ok",
      status: "success",
      durationMs: 128,
      artifactId: "art-1",
    },
  }}
  play={async ({ canvas, userEvent, args }) => {
    const toggle = canvas.getByRole("button", { name: /workspace\.apply_patch/i });
    await userEvent.click(toggle);
    await expect(canvas.getByRole("heading", { name: "Parameters" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Result" })).toBeVisible();
    const outputCode = await canvas.findByText(
      (_content, node) => node?.tagName === "CODE" && /patched 1 file/.test(node.textContent ?? ""),
    );
    await expect(outputCode).toBeVisible();
    const openBtn = canvas.getByRole("button", { name: /在右侧查看 Artifact/ });
    await userEvent.click(openBtn);
    await expect(args.onOpenArtifact).toHaveBeenCalledWith("art-1");
  }}
/>

<!-- Failed tool call -->
<Story
  name="Error"
  exportName="ErrorState"
  args={{
    block: {
      type: "tool_call",
      id: "tc-err",
      toolName: "cargo.test",
      summary: "执行 sse_keepalive 集成测试",
      input: { package: "everfold-gateway" },
      output: "error[E0433]: failed to resolve: use of undeclared type `KeepAlive`",
      status: "error",
      durationMs: 412,
    },
  }}
/>
