<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import MarkdownRenderer from "./MarkdownRenderer.svelte";
  import { expect } from "storybook/test";

  const { Story } = preview.meta({
    component: MarkdownRenderer,
    tags: ["autodocs"],
  });

  const xssScript = "<scr" + "ipt>window.__xssTriggered = true;</scr" + "ipt>";
  const goSnippet = [
    "```go",
    "package main",
    "",
    "imp" + 'ort "embed"',
    "",
    "//go:embed all:build",
    "var spaFS embed.FS",
    "```",
  ].join("\n");
  const sampleMarkdown = `## Agent 部署校验摘要

已完成静态产物与后端协议核对：

- \`200.html\` 禁用缓存，\`/_app/immutable/*\` 启用不可变长缓存
- 危险脚本会被自动剥离：${xssScript}<img src="x" onerror="window.__xssTriggered = true" />

| 后端框架 | 静态嵌入 | 状态 |
| :--- | :--- | :--- |
| Rust Axum | rust-embed | 就绪 |
| Go Gin | embed.FS | 就绪 |

${goSnippet}
`;
</script>

<!-- Rich Markdown with Rust/Go code blocks, table, and XSS sanitization check -->
<Story
  name="RichMarkdown"
  args={{
    markdown: sampleMarkdown,
  }}
  play={async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("heading", { name: "Agent 部署校验摘要" })).toBeVisible();
    await expect(canvas.getByText("rust-embed")).toBeVisible();
    await expect(canvasElement.querySelector("script")).toBeNull();
    await expect(canvasElement.querySelector("img")).toBeNull();
  }}
/>
