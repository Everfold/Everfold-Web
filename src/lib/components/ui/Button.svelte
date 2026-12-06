<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  type Variant = "primary" | "secondary" | "ghost" | "danger";
  type Size = "sm" | "md" | "icon";

  interface Props extends HTMLButtonAttributes {
    variant?: Variant;
    size?: Size;
    children?: Snippet;
  }

  let {
    variant = "secondary",
    size = "md",
    type = "button",
    disabled = false,
    class: className = "",
    children,
    ...rest
  }: Props = $props();

  const variantClasses: Record<Variant, string> = {
    primary: "bg-accent text-accent-ink hover:bg-accent-hover border border-transparent shadow-xs",
    secondary:
      "bg-surface text-ink hover:bg-subtle border border-border hover:border-border-strong",
    ghost: "bg-transparent text-ink-muted hover:text-ink hover:bg-subtle border border-transparent",
    danger: "bg-status-danger text-white hover:opacity-90 border border-transparent shadow-xs",
  };

  const sizeClasses: Record<Size, string> = {
    sm: "h-8 px-3 text-[13px] gap-1.5 rounded-md",
    md: "h-9 px-3.5 text-sm gap-2 rounded-lg",
    icon: "h-8 w-8 p-0 rounded-md",
  };
</script>

<button
  {type}
  {disabled}
  class={[
    "inline-flex shrink-0 cursor-pointer items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</button>
