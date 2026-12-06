<script lang="ts">
  import * as Code from "#lib/components/ai-elements/code";
  import type { SupportedLanguage } from "#lib/components/ai-elements/code/shiki";
  import { cn } from "#lib/utils";

  interface Props {
    code: string;
    lang?: string;
    class?: string;
  }

  let { code, lang = "text", class: className = "" }: Props = $props();

  const supportedLangs: readonly SupportedLanguage[] = [
    "bash",
    "diff",
    "go",
    "html",
    "javascript",
    "json",
    "rust",
    "sql",
    "svelte",
    "typescript",
    "python",
    "tsx",
    "jsx",
    "css",
    "yaml",
    "text",
  ];

  const langAliases: Record<string, SupportedLanguage> = {
    rs: "rust",
    ts: "typescript",
    js: "javascript",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    yml: "yaml",
    md: "text",
    markdown: "text",
    golang: "go",
  };

  let resolvedLang = $derived.by<SupportedLanguage>(() => {
    const normalized = (lang ?? "text").trim().toLowerCase();
    const aliased = langAliases[normalized];
    if (aliased) return aliased;
    return supportedLangs.find((item) => item === normalized) ?? "text";
  });
</script>

<div class={cn("my-3 overflow-hidden rounded-lg border border-border bg-code", className)}>
  <div
    class="flex items-center justify-between border-b border-border bg-subtle/60 px-3 py-1.5 text-[13px] text-ink-muted"
  >
    <span class="font-mono font-medium">{lang || "text"}</span>
  </div>
  <Code.Root {code} lang={resolvedLang} hideLines class="border-0 bg-transparent">
    <Code.CopyButton />
  </Code.Root>
</div>
