import { expect, test, type Page } from '@playwright/test'

const BUG_QUERY = '展示 5 月到 6 月的 bug 列表'
const REVENUE_QUERY = '我是钱包科技的经理我想知道钱包科技目前的营收情况'
const REQUIREMENT_QUERY = '展示需求池'

const gotoWorkspace = async (page: Page) => {
  await page.goto('/ai/workspace')
  await expect(page.getByTestId('assistant-panel')).toBeVisible()
}

const submitMessage = async (page: Page, value: string) => {
  const sender = page.getByPlaceholder('例如：展示 5 月到 6 月的 bug 列表')
  await expect(sender).toBeVisible()
  await sender.fill(value)
  await sender.press('Enter')
}

const playLatestRender = async (page: Page) => {
  const playButtons = page.getByRole('button', { name: /播放到工作台/ })
  await expect(playButtons.last()).toBeVisible()
  await playButtons.last().click()
}

const ensureLatestRenderApplied = async (page: Page) => {
  const workspaceCanvas = page.getByTestId('workspace-canvas')
  const playButton = page.getByRole('button', { name: /播放到工作台/ }).last()

  try {
    await playButton.waitFor({ state: 'visible', timeout: 5000 })
    await playButton.click()
  } catch {
    await workspaceCanvas.waitFor({ state: 'visible', timeout: 5000 })
  }
}

const openBugWorkbench = async (page: Page) => {
  await submitMessage(page, BUG_QUERY)
  await expect(page.getByTestId('chat-stage')).toHaveAttribute('data-stage', 'chat_staged')
  await playLatestRender(page)
  await expect(page.getByTestId('workspace-canvas')).toBeVisible()
  await expect(page.getByTestId('workbench-block-widget_bug_table')).toBeVisible()
}

const saveCurrentWorkbench = async (page: Page) => {
  await expect(page.getByTestId('save-to-my-workbench')).toBeVisible()
  await page.getByTestId('save-to-my-workbench').click()
}

const switchToMyWorkbench = async (page: Page) => {
  await page.getByTestId('global-nav-item-my_workbench').click()
  await expect(page.getByTestId('my-workbench-view')).toBeVisible()
}

const switchToAiAssistant = async (page: Page) => {
  await page.getByTestId('global-nav-item-ai').click()
  await expect(page.getByTestId('assistant-panel')).toBeVisible()
}

const activateWorkbenchTab = async (page: Page, title: string | RegExp) => {
  const overflowButton = page.locator('.ant-tabs-nav-more')
  if (await overflowButton.isVisible()) {
    await overflowButton.click()
    await page.locator('.ant-tabs-dropdown').getByText(title).click()
    return
  }

  await page.getByRole('tab', { name: title }).first().click()
}

const expectNoPageScrollbar = async (page: Page) => {
  const pageMetrics = await page.evaluate(() => ({
    bodyScrollHeight: document.body.scrollHeight,
    bodyClientHeight: document.body.clientHeight,
    documentScrollHeight: document.documentElement.scrollHeight,
    documentClientHeight: document.documentElement.clientHeight,
  }))

  expect(pageMetrics.bodyScrollHeight).toBe(pageMetrics.bodyClientHeight)
  expect(pageMetrics.documentScrollHeight).toBe(pageMetrics.documentClientHeight)
}

test.describe('ismart AI workspace shell', () => {
  test('loads with centered chat and no workspace before any render is played', async ({ page }) => {
    await gotoWorkspace(page)

    await expect(page.getByTestId('global-nav-item-ai')).toBeVisible()
    await expect(page.getByTestId('global-nav-item-my_workbench')).toBeVisible()
    await expect(page.getByTestId('conversation-history-rail')).toBeVisible()
    await expect(page.getByTestId('chat-stage')).toHaveAttribute('data-stage', 'chat_idle')
    await expect(page.getByTestId('workspace-canvas')).toHaveCount(0)
    await expect(page.getByTestId('chat-composer-dock')).toBeVisible()
    await expect(page.getByTestId('chat-prompt-panel')).toBeVisible()
    await expectNoPageScrollbar(page)
  })

  test('allows dismissing the recommendation panel while keeping the composer fixed', async ({ page }) => {
    await gotoWorkspace(page)

    await expect(page.getByTestId('chat-prompt-panel')).toBeVisible()
    await page.getByTestId('dismiss-prompt-panel').click()
    await expect(page.getByTestId('chat-prompt-panel')).toHaveCount(0)
    await expect(page.getByTestId('chat-composer-dock')).toBeVisible()
  })

  test('supports renaming and deleting conversations from the history context menu', async ({ page }) => {
    await gotoWorkspace(page)

    const defaultConversation = page.getByTestId('conversation-item-conversation_default')
    await expect(defaultConversation).toBeVisible()

    await page.getByRole('button', { name: '新建会话' }).click()
    await defaultConversation.hover()
    await page.getByLabel('会话菜单-ismart AI 工作台').click()
    await page.locator('[role="menu"]').last().getByRole('menuitem', { name: /重命名/ }).click()
    await page.getByTestId('rename-conversation-input').fill('需求池分析')
    await page.getByRole('button', { name: /保\s*存/ }).click()
    await expect(page.getByText('需求池分析')).toBeVisible()

    await page.getByTestId('conversation-item-conversation_default').hover()
    await page.getByLabel('会话菜单-需求池分析').click()
    await page.locator('[role="menu"]').last().getByRole('menuitem', { name: /删\s*除/ }).click()
    await expect(page.getByTestId('conversation-item-conversation_default')).toHaveCount(0)
  })

  test('keeps the AI workbench temporary and non-authoring while still allowing slice interactions', async ({
    page,
  }) => {
    await gotoWorkspace(page)
    await openBugWorkbench(page)

    const bugTableBlock = page.getByTestId('workbench-block-widget_bug_table')
    await bugTableBlock.hover()
    await expect(page.getByTestId('drag-handle-widget_bug_table')).toHaveCount(0)

    await bugTableBlock.click()
    await expect(bugTableBlock).toHaveAttribute('data-selected', 'false')
    await expect(page.getByTestId('resize-handle-se-widget_bug_table')).toHaveCount(0)

    const titleInput = bugTableBlock.getByLabel('title-bug_1')
    await titleInput.fill('支付页验证码重复发送-临时态编辑')
    await expect(titleInput).toHaveValue('支付页验证码重复发送-临时态编辑')
  })

  test('saves the current AI workbench into 我的工作台 and preserves the temporary AI state when navigating back', async ({
    page,
  }) => {
    await gotoWorkspace(page)
    await openBugWorkbench(page)
    await saveCurrentWorkbench(page)

    await switchToMyWorkbench(page)
    await expect(page.getByTestId('my-workbench-tabs')).toBeVisible()
    await expect(page.getByRole('tab')).toHaveCount(1)
    await expect(page.getByTestId('workbench-block-widget_bug_metrics')).toBeVisible()
    await expect(page.getByTestId('drag-handle-widget_bug_table')).toHaveCount(0)

    await switchToAiAssistant(page)
    await expect(page.getByTestId('workspace-canvas')).toBeVisible()
    await expect(page.getByTestId('workbench-block-widget_bug_table')).toBeVisible()
  })

  test('enables drag and resize only in 我的工作台 edit mode and keeps edits in preview mode', async ({
    page,
  }) => {
    await gotoWorkspace(page)
    await openBugWorkbench(page)
    await saveCurrentWorkbench(page)
    await switchToMyWorkbench(page)

    const activityBlock = page.getByTestId('workbench-block-widget_bug_activity')
    const activityItem = page.getByTestId('workspace-item-widget_bug_activity')

    await activityBlock.hover()
    await expect(page.getByTestId('drag-handle-widget_bug_activity')).toHaveCount(0)

    await page.getByTestId('my-workbench-mode-switch').click()
    await expect(page.getByTestId('my-workbench-mode-switch')).toHaveAttribute('aria-checked', 'true')

    await activityBlock.hover()
    await expect(page.getByTestId('drag-handle-widget_bug_activity')).toBeVisible()
    const dragHandle = page.getByTestId('drag-handle-widget_bug_activity')
    const metricsItem = page.getByTestId('workspace-item-widget_bug_metrics')
    const dragHandleBox = await dragHandle.boundingBox()
    const metricsItemBox = await metricsItem.boundingBox()
    if (!dragHandleBox || !metricsItemBox) {
      throw new Error('drag handle or metrics item is not visible for pointer drag test')
    }

    await page.mouse.move(
      dragHandleBox.x + dragHandleBox.width / 2,
      dragHandleBox.y + dragHandleBox.height / 2,
    )
    await page.mouse.down()
    await expect(activityBlock).toHaveAttribute('data-dragging', 'true')
    await page.mouse.move(metricsItemBox.x + 24, metricsItemBox.y + 24, { steps: 16 })
    await expect(metricsItem).toHaveAttribute('data-drop-target', 'true')
    await page.mouse.up()
    await expect(activityItem).toHaveAttribute('data-order', '0')

    await activityBlock.click()
    await expect(activityBlock).toHaveAttribute('data-selected', 'true')
    await expect(page.getByTestId('resize-handle-se-widget_bug_activity')).toBeVisible()
    await expect(activityItem).toHaveAttribute('data-span', '6')

    await page.getByText('iSmart').click()
    await expect(activityBlock).toHaveAttribute('data-selected', 'false')
    await expect(page.getByTestId('resize-handle-se-widget_bug_activity')).toHaveCount(0)

    await activityBlock.click()
    await expect(activityBlock).toHaveAttribute('data-selected', 'true')
    await expect(page.getByTestId('resize-handle-se-widget_bug_activity')).toBeVisible()

    const resizeHandle = page.getByTestId('resize-handle-se-widget_bug_activity')
    const handleBox = await resizeHandle.boundingBox()
    if (!handleBox) throw new Error('resize handle is not visible in my workbench edit mode')
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(handleBox.x + 180, handleBox.y + 100, { steps: 12 })
    await page.mouse.up()

    await expect(activityItem).not.toHaveAttribute('data-span', '6')

    await page.getByTestId('my-workbench-mode-switch').click()
    await expect(page.getByTestId('drag-handle-widget_bug_activity')).toHaveCount(0)
    await expect(page.getByTestId('resize-handle-se-widget_bug_activity')).toHaveCount(0)
    await expect(activityItem).not.toHaveAttribute('data-span', '6')
  })

  test('shows a right-side empty drop zone and lands the block into that exact gap', async ({
    page,
  }) => {
    await gotoWorkspace(page)
    await openBugWorkbench(page)
    await saveCurrentWorkbench(page)
    await switchToMyWorkbench(page)
    await page.getByTestId('my-workbench-mode-switch').click()

    const metricsBlock = page.getByTestId('workbench-block-widget_bug_metrics')
    const metricsItem = page.getByTestId('workspace-item-widget_bug_metrics')
    const dragHandle = page.getByTestId('drag-handle-widget_bug_metrics')

    await metricsBlock.hover()
    await expect(dragHandle).toBeVisible()

    const dragHandleBox = await dragHandle.boundingBox()
    if (!dragHandleBox) {
      throw new Error('metrics drag handle is not visible for empty-zone drag test')
    }

    await page.mouse.move(
      dragHandleBox.x + dragHandleBox.width / 2,
      dragHandleBox.y + dragHandleBox.height / 2,
    )
    await page.mouse.down()
    await expect(metricsBlock).toHaveAttribute('data-dragging', 'true')

    const topRightZone = page
      .locator('[data-testid="workspace-empty-drop-zone"][data-col-start="7"][data-row-start="1"]')
      .first()
    await expect(topRightZone).toBeVisible()
    const topRightZoneBox = await topRightZone.boundingBox()
    if (!topRightZoneBox) {
      throw new Error('top-right empty drop zone is not visible for metrics block')
    }

    await page.mouse.move(
      topRightZoneBox.x + topRightZoneBox.width / 2,
      topRightZoneBox.y + topRightZoneBox.height / 2,
      { steps: 18 },
    )
    await expect(topRightZone).toHaveAttribute('data-active', 'true')
    await page.mouse.up()

    await expect(metricsItem).toHaveAttribute('data-col-start', '7')
    await expect(metricsItem).toHaveAttribute('data-grid-row-start', '1')
  })

  test('creates multiple saved snapshots, supports tab switching, and keeps overflowing tabs reachable', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 980, height: 900 })
    await gotoWorkspace(page)
    await openBugWorkbench(page)
    await saveCurrentWorkbench(page)

    await submitMessage(page, REVENUE_QUERY)
    await expect(page.getByText(/钱包科技当前最新月营收为/)).toBeVisible()
    await expect(page.getByTestId('workbench-block-widget_revenue_trend')).toBeVisible()
    await saveCurrentWorkbench(page)

    for (let index = 0; index < 6; index += 1) {
      await saveCurrentWorkbench(page)
    }

    await switchToMyWorkbench(page)
    await expect(page.getByRole('tab')).toHaveCount(8)

    const navMetrics = await page.locator('.ant-tabs-nav-wrap').evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }))
    expect(navMetrics.scrollWidth).toBeGreaterThan(navMetrics.clientWidth)

    const overflowButton = page.locator('.ant-tabs-nav-more')
    await expect(overflowButton).toBeVisible()
    await activateWorkbenchTab(page, '钱包科技 营收工作台 副本 1')
    await expect(page.getByTestId('workbench-block-widget_revenue_trend')).toBeVisible()
    await expect(page.getByTestId('workbench-block-widget_bug_table')).toHaveCount(0)

    await activateWorkbenchTab(page, /Bug 工作台 .* 副本 1/)
    await expect(page.getByTestId('workbench-block-widget_bug_table')).toBeVisible()
    await expect(page.getByTestId('workbench-block-widget_revenue_trend')).toHaveCount(0)
  })

  test('supports requirement pool schema rendering and same-topic gantt append', async ({ page }) => {
    await gotoWorkspace(page)
    await submitMessage(page, REQUIREMENT_QUERY)
    await ensureLatestRenderApplied(page)

    await expect(page.getByTestId('workspace-canvas')).toBeVisible()
    await expect(page.getByTestId('editable-requirement-table')).toBeVisible()

    await submitMessage(page, '再加一个甘特图展示')
    await expect(page.getByText(/追加了甘特图视图/)).toBeVisible()
    await expect(page.getByTestId('requirement-gantt-widget')).toBeVisible()
  })
})
