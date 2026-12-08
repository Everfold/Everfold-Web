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
      onSubmit: fn(),
      onStop: fn(),
      onModelChange: fn(),
    },
  });
</script>

<!-- Idle composer ready for input and submit -->
<Story
  name="Idle"
  args={{
    isRunning: false,
    mode: "plan",
  }}
  play={async ({ canvas, userEvent, args }) => {
    const textarea = canvas.getByRole("textbox", { name: "向 Agent 发送指令" });
    await userEvent.type(textarea, "检查 Axum SSE 路由");
    const submitBtn = canvas.getByRole("button", { name: "发送指令" });
    await userEvent.click(submitBtn);
    await expect(args.onSubmit).toHaveBeenCalledWith("检查 Axum SSE 路由", "plan");
  }}
/>

<!-- Streaming composer showing Stop button -->
<Story
  name="Streaming"
  args={{
    isRunning: true,
    mode: "auto",
  }}
  play={async ({ canvas, userEvent, args }) => {
    const stopBtn = canvas.getByRole("button", { name: "停止" });
    await userEvent.click(stopBtn);
    await expect(args.onStop).toHaveBeenCalledTimes(1);
  }}
/>
