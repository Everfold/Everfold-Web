<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import { DEMO_MODELS } from "#lib/agent/client";
  import Composer from "./Composer.svelte";
  import { expect, fn } from "storybook/test";

  const { Story } = preview.meta({
    component: Composer,
    tags: ["autodocs"],
    args: {
      models: DEMO_MODELS,
      selectedModelId: DEMO_MODELS[0].id,
      reasoningEffort: DEMO_MODELS[0].defaultEffort,
      onSubmit: fn(),
      onPause: fn(),
      onResume: fn(),
      onStop: fn(),
      onModelEffortChange: fn(),
    },
  });
</script>

<!-- Idle composer ready for input and submit -->
<Story
  name="Idle"
  args={{
    isRunning: false,
    loopState: "idle",
    mode: "plan",
  }}
  play={async ({ canvas, userEvent, args }) => {
    const textarea = canvas.getByRole("textbox", { name: "向 Agent 发送指令" });
    await userEvent.type(textarea, "检查 Axum SSE 路由");
    const submitBtn = canvas.getByRole("button", { name: "发送指令" });
    await userEvent.click(submitBtn);
    await expect(args.onSubmit).toHaveBeenCalledWith("检查 Axum SSE 路由", "plan", undefined);
  }}
/>

<!-- Streaming composer showing Pause and Stop buttons -->
<Story
  name="Running"
  args={{
    isRunning: true,
    loopState: "executing_action",
    mode: "auto",
  }}
  play={async ({ canvas, userEvent, args }) => {
    const pauseBtn = canvas.getByRole("button", { name: "暂停" });
    await userEvent.click(pauseBtn);
    await expect(args.onPause).toHaveBeenCalledTimes(1);

    const stopBtn = canvas.getByRole("button", { name: "停止" });
    await userEvent.click(stopBtn);
    await expect(args.onStop).toHaveBeenCalledTimes(1);
  }}
/>

<!-- Paused composer ready for steering guidance or direct resume -->
<Story
  name="Paused"
  args={{
    isRunning: false,
    loopState: "paused",
    mode: "plan",
  }}
  play={async ({ canvas, userEvent, args }) => {
    const textarea = canvas.getByRole("textbox", { name: "向 Agent 发送指令" });
    await userEvent.type(textarea, "跳过构建直接输出 Diff");
    const resumeBtn = canvas.getByRole("button", { name: "引导并继续" });
    await userEvent.click(resumeBtn);
    await expect(args.onResume).toHaveBeenCalledWith("跳过构建直接输出 Diff", undefined);
  }}
/>
