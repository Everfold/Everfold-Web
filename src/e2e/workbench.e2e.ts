import { expect, test } from "@playwright/test";

test.describe("Everfold Agent Workbench", () => {
  test("home workbench renders cleanly with zero horizontal overflow on desktop and mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "今天想让 Agent 协助什么？" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "向 Agent 发送指令" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /审查 Rust Axum SSE 路由并生成补丁/ }),
    ).toBeVisible();

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(desktopOverflow).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(mobileOverflow).toBe(false);

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await expect(page.getByRole("button", { name: "收起导航" })).toBeVisible();
    await page.getByRole("button", { name: "收起导航" }).click();
  });

  test("streams tool calls, pauses for HITL approval, resumes, and opens Artifact in Inspector", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const composer = page.getByRole("textbox", { name: "向 Agent 发送指令" });
    await composer.fill("审查 Rust Axum SSE 路由并生成补丁");
    await page.getByRole("button", { name: "发送指令" }).click();

    await expect(page).toHaveURL(/\/c\/thr-/);
    await expect(page.getByText("workspace.grep")).toBeVisible({ timeout: 10000 });

    const approveBtn = page.getByRole("button", { name: "批准执行" });
    await expect(approveBtn).toBeVisible({ timeout: 10000 });
    await approveBtn.click();

    await expect(page.getByText(/已批准：/)).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("heading", { name: "核心改动说明" })).toBeVisible({
      timeout: 10000,
    });

    const artifactBtn = page.getByRole("button", {
      name: /Axum SSE Keepalive 与断点续传补丁/,
    });
    await expect(artifactBtn).toBeVisible();
    await artifactBtn.click();

    const inspector = page.getByRole("complementary", { name: "检查器面板" });
    await expect(inspector).toBeVisible();
    await expect(page.getByRole("separator", { name: "调整检查器宽度" })).toBeVisible();
    await expect(inspector.getByText(/AfterSeqQuery/)).toBeVisible();

    await inspector.getByRole("tab", { name: /执行日志/ }).click();
    await expect(inspector.getByText("#1", { exact: true })).toBeVisible();
  });

  test("navigates across /agents, /runs, and /settings and updates color-scheme meta", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByRole("link", { name: "Agent 目录" }).click();
    await expect(page).toHaveURL(/\/agents$/);
    await expect(page.getByRole("heading", { name: "已部署的 Agent 实例" })).toBeVisible();
    await expect(page.getByText("Everfold Coder")).toBeVisible();

    await page.getByRole("link", { name: "运行与审批" }).click();
    await expect(page).toHaveURL(/\/runs$/);
    await expect(page.getByRole("heading", { name: /待处理人工审批/ })).toBeVisible();

    await page.getByRole("link", { name: "设置" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "外观主题" })).toBeVisible();

    await page.getByText("深色", { exact: true }).click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");

    await page.getByText("跟随系统", { exact: true }).click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      "content",
      "light dark",
    );
  });

  test("switches language between zh-CN and English reactively and persists across reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await page.getByRole("link", { name: "设置" }).click();
    await expect(page.getByRole("heading", { name: "外观主题" })).toBeVisible();

    await page.getByText("English", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Agents" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Runs & approvals" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();

    await page.getByRole("link", { name: "Everfold" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: "What should the Agent work on today?" }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { name: "What should the Agent work on today?" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Switch UI language" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(page.getByRole("heading", { name: "今天想让 Agent 协助什么？" })).toBeVisible();
  });

  test("supports touch-friendly navigation, zero overflow across all routes, and overlay Inspector on mobile", async ({
    page,
  }) => {
    const assertNoHorizontalOverflow = async () => {
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
    };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await assertNoHorizontalOverflow();

    const menuButton = page.getByRole("button", { name: "打开会话导航" });
    await expect(menuButton).toBeVisible();
    const menuBox = await menuButton.boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox!.width).toBeGreaterThanOrEqual(44);
    expect(menuBox!.height).toBeGreaterThanOrEqual(44);

    const composer = page.getByRole("textbox", { name: "向 Agent 发送指令" });
    const composerFontSize = await composer.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).fontSize),
    );
    expect(composerFontSize).toBeGreaterThanOrEqual(16);

    await menuButton.click();
    const deleteThreadBtn = page.getByRole("button", { name: /删除会话/ }).first();
    await expect(deleteThreadBtn).toBeVisible();
    const deleteOpacity = await deleteThreadBtn.evaluate((el) => getComputedStyle(el).opacity);
    expect(deleteOpacity).toBe("1");

    await page.getByRole("link", { name: "Agent 目录" }).click();
    await expect(page).toHaveURL(/\/agents$/);
    await expect(page.getByRole("heading", { name: "已部署的 Agent 实例" })).toBeVisible();
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "运行与审批" }).click();
    await expect(page).toHaveURL(/\/runs$/);
    await expect(page.getByTestId("runs-mobile-list")).toBeVisible();
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "设置" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    const baseUrlInput = page.locator("#backend-base-url");
    await expect(baseUrlInput).toBeVisible();
    const baseUrlFontSize = await baseUrlInput.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).fontSize),
    );
    expect(baseUrlFontSize).toBeGreaterThanOrEqual(16);
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "Everfold" }).click();
    await expect(page).toHaveURL(/\/$/);

    await composer.fill("审查 Rust Axum SSE 路由并生成补丁");
    await page.getByRole("button", { name: "发送指令" }).click();
    await expect(page).toHaveURL(/\/c\/thr-/);
    await assertNoHorizontalOverflow();

    const approveBtn = page.getByRole("button", { name: "批准执行" });
    await expect(approveBtn).toBeVisible({ timeout: 10000 });
    await approveBtn.click();

    await expect(page.getByText(/已批准：/)).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow();

    const artifactBtn = page.getByRole("button", {
      name: /Axum SSE Keepalive 与断点续传补丁/,
    });
    await expect(artifactBtn).toBeVisible({ timeout: 10000 });
    await artifactBtn.click();

    const inspector = page.getByRole("complementary", { name: "检查器面板" });
    await expect(inspector).toBeVisible();
    await expect(page.getByRole("separator", { name: "调整检查器宽度" })).not.toBeVisible();
    const inspectorBox = await inspector.boundingBox();
    expect(inspectorBox).not.toBeNull();
    expect(inspectorBox!.width).toBeGreaterThanOrEqual(380);
    await assertNoHorizontalOverflow();

    await inspector.getByRole("button", { name: "关闭检查器" }).click();
    await expect(inspector).not.toBeVisible();
  });
});
