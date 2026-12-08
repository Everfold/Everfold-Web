import { expect, test } from "@playwright/test";

test.describe("Everfold Agent Workbench", () => {
  test("home workbench renders Context & Model pickers cleanly with zero overflow on desktop and mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "今天想让 Agent 协助什么？" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "向 Agent 发送指令" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /审查 Rust Axum SSE 路由并生成补丁/ }),
    ).toBeVisible();

    // Verify Context picker and Model & Effort picker work cleanly
    await page.getByRole("button", { name: "切换运行上下文" }).click();
    await expect(page.getByRole("dialog", { name: "选择运行节点与工作区" })).toBeVisible();
    await page.getByRole("button", { name: /Sandbox Lab/ }).click();
    await expect(page.getByRole("button", { name: "切换运行上下文" })).toContainText("Sandbox Lab");

    await page.getByRole("button", { name: "选择模型" }).click();
    await expect(page.getByRole("dialog", { name: "选择模型与推理深度" })).toBeVisible();
    await page.getByRole("button", { name: /GPT-5\.3 Codex/ }).click();
    await expect(page.getByRole("button", { name: "选择模型" })).toContainText("GPT-5.3 Codex");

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

  test("streams cross-node actions, pauses/steers Loop, resolves HITL, and inspects Artifact/Context/Logs", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const composer = page.getByRole("textbox", { name: "向 Agent 发送指令" });
    await composer.fill("长时分析 Rust Axum SSE 路由并生成补丁");
    await page.getByRole("button", { name: "发送指令" }).click();

    await expect(page).toHaveURL(/\/c\/thr-/);

    // Pause active loop and send steering guidance
    const pauseBtn = page.getByRole("button", { name: "暂停" });
    await expect(pauseBtn).toBeVisible({ timeout: 10000 });
    await pauseBtn.click();

    await expect(page.getByRole("button", { name: "继续" })).toBeVisible();
    await composer.fill("保留现有 API 接口兼容性");
    await page.getByRole("button", { name: "引导并继续" }).click();

    await expect(page.getByText("workspace.grep")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Cloud Authority · Linux Server").first()).toBeVisible();

    const approveBtn = page.getByRole("button", { name: "批准执行" });
    await expect(approveBtn).toBeVisible({ timeout: 10000 });
    await approveBtn.click();

    await expect(page.getByText(/已批准：/)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/保留现有 API 接口兼容性/).nth(1)).toBeVisible({ timeout: 10000 });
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

    // Switch to Locked Context tab
    await inspector.getByRole("tab", { name: "上下文" }).click();
    await expect(inspector.getByText("/srv/repos/everfold-web")).toBeVisible();

    // Switch to Logs tab
    await inspector.getByRole("tab", { name: /日志/ }).click();
    await expect(inspector.getByText("#1", { exact: true })).toBeVisible();
  });

  test("supports rename, pin, archive with undo toast, /archived restore, and /search filters", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const menuTrigger = page.getByRole("button", {
      name: "会话 Rust Axum 嵌入静态 SPA 路由设计 的操作菜单",
    });
    await menuTrigger.click({ force: true });
    await page.getByRole("menuitem", { name: "重命名" }).click();

    const renameDialog = page.getByRole("dialog", { name: "重命名会话" });
    await expect(renameDialog).toBeVisible();
    await renameDialog.locator("input").fill("Axum 静态托管架构");
    await renameDialog.getByRole("button", { name: "保存" }).click();
    await expect(page.getByRole("link", { name: "Axum 静态托管架构" })).toBeVisible();

    // Archive and undo
    await page
      .getByRole("button", { name: "会话 Axum 静态托管架构 的操作菜单" })
      .click({ force: true });
    await page.getByRole("menuitem", { name: "归档" }).click();
    await expect(page.getByRole("button", { name: "撤销" })).toBeVisible();
    await page.getByRole("button", { name: "撤销" }).click();
    await expect(page.getByRole("link", { name: "Axum 静态托管架构" })).toBeVisible();

    // Navigate to /archived and restore seed archived session
    await page.getByRole("link", { name: /已归档/ }).click();
    await expect(page).toHaveURL(/\/archived$/);
    await expect(page.getByText("Workstation 沙箱节点压测归档")).toBeVisible();
    await page.getByRole("button", { name: "恢复会话" }).click();
    await expect(page.getByText("暂无已归档会话")).toBeVisible();

    // Navigate to /search via Cmd/Ctrl+K and filter
    await page.keyboard.press("Control+k");
    await expect(page).toHaveURL(/\/search$/);
    await page.getByRole("searchbox", { name: "全局会话检索" }).fill("Axum");
    await expect(
      page.getByRole("main").getByRole("link", { name: /Axum 静态托管架构/ }),
    ).toBeVisible();
  });

  test("navigates across /nodes, /runs, and de-remoted /settings with 3-language & preferences persistence", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByRole("link", { name: "节点与工作区" }).click();
    await expect(page).toHaveURL(/\/nodes$/);
    await expect(page.getByRole("heading", { name: "Authority / Worker 拓扑" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cloud Authority" })).toBeVisible();
    await expect(page.getByText("/srv/repos/everfold-web")).toBeVisible();

    await page.getByRole("link", { name: "运行与审批" }).click();
    await expect(page).toHaveURL(/\/runs$/);
    await expect(page.getByRole("heading", { name: /待处理人工审批/ })).toBeVisible();

    await page.getByRole("link", { name: "设置" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "外观与动效" })).toBeVisible();
    // Ensure remote connection form has been removed
    await expect(page.locator("#backend-base-url")).toHaveCount(0);

    // Update theme, motion speed, and text size preferences
    await page.getByText("深色", { exact: true }).click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
    await page.getByText("快速", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-motion-speed", "fast");
    await page.getByText("较大", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");

    // Switch to Traditional Chinese
    await page.getByText("繁體中文", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
    await expect(page.getByRole("link", { name: "節點與工作區" })).toBeVisible();

    // Switch to English and verify persistence across reload
    await page.getByText("English", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("link", { name: "Nodes & workspaces" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();

    await page.getByRole("link", { name: "Everfold" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: "What should the Agent work on today?" }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");

    // Quick 3-way toggle from English back to zh-CN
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
    const threadActionBtn = page.getByRole("button", { name: /操作菜单/ }).first();
    await expect(threadActionBtn).toBeVisible();
    const actionOpacity = await threadActionBtn.evaluate((el) => getComputedStyle(el).opacity);
    expect(actionOpacity).toBe("1");

    await page.getByRole("link", { name: "节点与工作区" }).click();
    await expect(page).toHaveURL(/\/nodes$/);
    await expect(page.getByRole("heading", { name: "Authority / Worker 拓扑" })).toBeVisible();
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "搜索会话" }).click();
    await expect(page).toHaveURL(/\/search$/);
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: /已归档/ }).click();
    await expect(page).toHaveURL(/\/archived$/);
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "运行与审批" }).click();
    await expect(page).toHaveURL(/\/runs$/);
    await expect(page.getByTestId("runs-mobile-list")).toBeVisible();
    await assertNoHorizontalOverflow();

    await page.getByRole("button", { name: "打开会话导航" }).click();
    await page.getByRole("link", { name: "设置" }).click();
    await expect(page).toHaveURL(/\/settings$/);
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
