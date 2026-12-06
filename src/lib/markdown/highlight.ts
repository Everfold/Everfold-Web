import type { Highlighter, ThemedToken } from "shiki";

const CORE_LANGS = [
  "rust",
  "go",
  "typescript",
  "javascript",
  "svelte",
  "html",
  "css",
  "json",
  "bash",
  "yaml",
  "sql",
  "markdown",
] as const;

const LANG_ALIASES: Record<string, string> = {
  rs: "rust",
  ts: "typescript",
  js: "javascript",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
  golang: "go",
};

let highlighterPromise: Promise<Highlighter> | undefined;

async function getHighlighterInstance(): Promise<Highlighter> {
  highlighterPromise ??= import("shiki").then((shiki) =>
    shiki.createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [...CORE_LANGS],
    }),
  );
  return highlighterPromise;
}

export async function tokenizeCode(code: string, lang?: string): Promise<ThemedToken[][]> {
  const normalized = (lang ?? "text").trim().toLowerCase();
  const resolved = LANG_ALIASES[normalized] ?? normalized;

  try {
    const highlighter = await getHighlighterInstance();
    const loaded = highlighter.getLoadedLanguages();
    if (!loaded.includes(resolved) && resolved !== "text" && resolved !== "plaintext") {
      return code.split("\n").map((line) => [{ content: line, offset: 0 }]);
    }
    const result = highlighter.codeToTokens(code, {
      lang: (loaded.includes(resolved) ? resolved : "text") as Parameters<
        Highlighter["codeToTokens"]
      >[1]["lang"],
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
    });
    return result.tokens;
  } catch {
    return code.split("\n").map((line) => [{ content: line, offset: 0 }]);
  }
}

export function formatTokenStyle(htmlStyle?: Record<string, string> | string): string {
  if (!htmlStyle) return "";
  if (typeof htmlStyle === "string") return htmlStyle;
  return Object.entries(htmlStyle)
    .map(([key, value]) => `${key}:${value}`)
    .join(";");
}
