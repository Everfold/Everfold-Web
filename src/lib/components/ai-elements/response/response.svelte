<script lang="ts">
  import { Streamdown, code, math, mermaid, cjk, type StreamdownProps } from "streamdown-svelte";
  import githubDarkDefault from "@shikijs/themes/github-dark-default";
  import githubLightDefault from "@shikijs/themes/github-light-default";
  import { theme } from "#lib/theme.svelte";
  import { cn } from "#lib/utils";

  type Props = StreamdownProps;

  let { content, class: className, ...restProps }: Props = $props();
  let currentTheme = $derived(
    theme.resolvedScheme === "dark" ? "github-dark-default" : "github-light-default",
  );
</script>

<div class={cn("size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}>
  <Streamdown
    {content}
    baseTheme="shadcn"
    shikiTheme={currentTheme}
    shikiThemes={{
      "github-light-default": githubLightDefault,
      "github-dark-default": githubDarkDefault,
    }}
    plugins={{ code, math, mermaid, cjk }}
    {...restProps}
  />
</div>
