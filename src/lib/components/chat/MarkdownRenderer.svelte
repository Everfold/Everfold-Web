<script lang="ts">
  import { Response } from "#lib/components/ai-elements/response";
  import { cn } from "#lib/utils";

  interface Props {
    markdown: string;
    class?: string;
  }

  let { markdown, class: className = "" }: Props = $props();
</script>

<Response content={markdown} class={cn("everfold-prose", className)} />
