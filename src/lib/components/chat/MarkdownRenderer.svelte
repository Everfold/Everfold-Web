<script lang="ts">
  import { marked } from "marked";
  import { safeHtml } from "#lib/markdown/sanitize";
  import CodeBlock from "./CodeBlock.svelte";

  interface Props {
    markdown: string;
    class?: string;
  }

  let { markdown, class: className = "" }: Props = $props();

  let tokens = $derived(marked.lexer(markdown));
</script>

<div class={["everfold-prose", className]}>
  {#each tokens as token, idx (idx)}
    {#if token.type === "space"}
      <!-- skip whitespace token -->
    {:else if token.type === "code"}
      <CodeBlock code={token.text} lang={token.lang ?? "text"} />
    {:else}
      <div {@attach safeHtml(marked.parser([token]))}></div>
    {/if}
  {/each}
</div>
