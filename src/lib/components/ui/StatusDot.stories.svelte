<script module lang="ts">
  import preview from "../../../../.storybook/preview";
  import StatusDot from "./StatusDot.svelte";

  const { Story } = preview.meta({
    component: StatusDot,
    tags: ["autodocs"],
    args: {
      showLabel: true,
    },
  });
</script>

<!-- Idle state -->
<Story name="Idle" args={{ status: "idle" }} />

<!-- Reasoning/thinking state -->
<Story name="Thinking" args={{ status: "thinking" }} />

<!-- Tool running state -->
<Story name="Running" args={{ status: "running" }} />

<!-- Waiting for human-in-the-loop approval -->
<Story name="Waiting" args={{ status: "waiting" }} />

<!-- Completed successfully -->
<Story name="Success" args={{ status: "success" }} />

<!-- Failed run state -->
<Story name="Error" exportName="ErrorState" args={{ status: "error" }} />
