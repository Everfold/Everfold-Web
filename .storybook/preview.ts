import "../src/routes/layout.css";
import { definePreview } from "@storybook/sveltekit";
import { i18n } from "../src/lib/i18n/index.svelte";

i18n.setPreference("zh-CN");

export default definePreview({
  addons: [],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});
