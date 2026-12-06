<script lang="ts">
  import { Check, Copy } from "@lucide/svelte";
  import { formatTokenStyle, tokenizeCode } from "#lib/markdown/highlight";

  interface Props {
    code: string;
    lang?: string;
    class?: string;
  }

  let { code, lang = "text", class: className = "" }: Props = $props();

  let tokensPromise = $derived(tokenizeCode(code, lang));
  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copied = false;
      }, 1600);
    } catch {
      copied = false;
    }
  }
</script>

<div class={["my-3 overflow-hidden rounded-lg border border-border bg-code", className]}>
  <div
    class="flex items-center justify-between border-b border-border bg-subtle/60 px-3 py-1.5 text-[13px] text-ink-muted"
  >
    <span class="font-mono font-medium">{lang || "text"}</span>
    <button
      type="button"
      onclick={handleCopy}
      class="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[13px] text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      aria-label={copied ? "已复制代码" : "复制代码"}
    >
      {#if copied}
        <Check class="h-3.5 w-3.5 text-status-success" />
        <span class="text-status-success">已复制</span>
      {:else}
        <Copy class="h-3.5 w-3.5" />
        <span>复制</span>
      {/if}
    </button>
  </div>
  <pre class="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-ink"><code
      >{#await tokensPromise}{code}{:then tokens}{#each tokens as line, lineIdx (lineIdx)}<span
            class="block min-h-[1.2em]"
            >{#each line as token, tokenIdx (tokenIdx)}<span
                class="shiki-token"
                style={formatTokenStyle(token.htmlStyle)}>{token.content}</span
              >{/each}</span
          >{/each}{:catch}{code}{/await}</code
    ></pre>
</div>
