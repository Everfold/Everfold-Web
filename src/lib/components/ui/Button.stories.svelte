<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import { Button } from "./button";
  import { expect, fn } from "storybook/test";

  const { Story } = preview.meta({
    component: Button,
    tags: ["autodocs"],
    args: {
      onclick: fn(),
    },
  });
</script>

<!-- Primary call-to-action button -->
<Story
  name="Primary"
  args={{ variant: "default" }}
  play={async ({ canvas, userEvent, args }) => {
    const btn = canvas.getByRole("button", { name: "新建会话" });
    await userEvent.click(btn);
    await expect(args.onclick).toHaveBeenCalledTimes(1);
  }}
>
  新建会话
</Story>

<!-- Secondary button -->
<Story name="Secondary" args={{ variant: "secondary" }}>取消操作</Story>

<!-- Ghost button -->
<Story name="Ghost" args={{ variant: "ghost" }}>查看日志</Story>

<!-- Destructive action button -->
<Story name="Destructive" args={{ variant: "destructive" }}>删除会话</Story>

<!-- Disabled button state -->
<Story
  name="Disabled"
  args={{ variant: "default", disabled: true }}
  play={async ({ canvas }) => {
    const btn = canvas.getByRole("button", { name: "发送中" });
    await expect(btn).toBeDisabled();
  }}
>
  发送中
</Story>
