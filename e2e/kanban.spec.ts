import { expect, test, type Locator, type Page } from "@playwright/test";

async function dragCardToTarget(
  page: Page,
  source: Locator,
  target: Locator
) {
  await source.scrollIntoViewIfNeeded();
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) {
    throw new Error("Could not resolve bounding boxes for drag and drop");
  }

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + Math.min(24, sourceBox.height / 2);
  const endX = targetBox.x + Math.min(48, targetBox.width / 2);
  const endY = targetBox.y + Math.min(40, targetBox.height / 2);

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // Cross the 6px activation distance threshold smoothly
  await page.mouse.move(startX + 12, startY + 6, { steps: 4 });
  await page.mouse.move(endX, endY, { steps: 16 });
  await page.waitForTimeout(80);
  await page.mouse.up();
}

test.describe("Cadence Kanban Board", () => {
  test("opens with five columns, dummy cards, and zero console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(msg.text());
      }
    });

    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: "Cadence" })
    ).toBeVisible();

    const expectedColumns = [
      { id: "col-backlog", title: "Backlog", count: "3" },
      { id: "col-ready", title: "Ready", count: "2" },
      { id: "col-in-progress", title: "In Progress", count: "2" },
      { id: "col-review", title: "In Review", count: "2" },
      { id: "col-done", title: "Done", count: "2" },
    ];

    for (const col of expectedColumns) {
      const section = page.getByTestId(`column-${col.id}`);
      await expect(section).toBeAttached();
      await expect(
        section.getByRole("heading", { level: 2, name: col.title })
      ).toBeAttached();
      await expect(page.getByTestId(`column-count-${col.id}`)).toHaveText(
        col.count
      );
    }

    await expect(page.getByText("11 cards")).toBeVisible();
    await expect(page.getByText("Audit keyboard navigation")).toBeVisible();
    await expect(
      page.getByText(
        "Verify tab order, focus rings, and escape handling across interactive controls."
      )
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("renames columns inline and handles Enter, Escape, and blank input", async ({
    page,
  }) => {
    await page.goto("/");

    const backlog = page.getByTestId("column-col-backlog");
    await backlog.getByRole("button", { name: "Backlog", exact: true }).click();

    const input = backlog.getByLabel("Rename column");
    await input.fill("Triage");
    await input.press("Enter");
    await expect(
      backlog.getByRole("heading", { level: 2, name: "Triage" })
    ).toBeVisible();

    // Escape reverts edit
    await backlog.getByRole("button", { name: "Triage", exact: true }).click();
    const escapeInput = backlog.getByLabel("Rename column");
    await escapeInput.fill("Discarded Name");
    await escapeInput.press("Escape");
    await expect(
      backlog.getByRole("heading", { level: 2, name: "Triage" })
    ).toBeVisible();

    // Blank input does not clear column name
    await backlog.getByRole("button", { name: "Triage", exact: true }).click();
    const blankInput = backlog.getByLabel("Rename column");
    await blankInput.fill("   ");
    await blankInput.press("Enter");
    await expect(
      backlog.getByRole("heading", { level: 2, name: "Triage" })
    ).toBeVisible();
  });

  test("adds and deletes cards and renders empty state when cleared", async ({
    page,
  }) => {
    await page.goto("/");

    const ready = page.getByTestId("column-col-ready");
    await ready.getByRole("button", { name: "Add card to Ready" }).click();

    await ready.getByLabel("Card title").fill("Launch telemetry audit");
    await ready
      .getByLabel("Card details")
      .fill("Confirm error boundaries and Web Vitals reporting.");
    await ready.getByRole("button", { name: "Add card", exact: true }).click();

    await expect(ready.getByText("Launch telemetry audit")).toBeVisible();
    await expect(
      ready.getByText("Confirm error boundaries and Web Vitals reporting.")
    ).toBeVisible();
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("3");
    await expect(page.getByText("12 cards")).toBeVisible();

    // Delete the newly added card
    await ready
      .getByRole("button", {
        name: "Delete Launch telemetry audit",
        exact: true,
      })
      .click({ force: true });
    await expect(ready.getByText("Launch telemetry audit")).toHaveCount(0);
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("2");
    await expect(page.getByText("11 cards")).toBeVisible();

    // Delete remaining cards to verify empty state
    await ready
      .getByRole("button", {
        name: "Delete Finalize surface color tokens",
        exact: true,
      })
      .click({ force: true });
    await ready
      .getByRole("button", {
        name: "Delete Draft starter card templates",
        exact: true,
      })
      .click({ force: true });

    await expect(page.getByTestId("column-count-col-ready")).toHaveText("0");
    await expect(
      ready.getByText("Drop a card here or add one below")
    ).toBeVisible();
  });

  test("drags a card between columns, into an empty column, and reorders within a column", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");

    // Empty the Ready column first
    const ready = page.getByTestId("column-col-ready");
    await ready
      .getByRole("button", {
        name: "Delete Finalize surface color tokens",
        exact: true,
      })
      .click({ force: true });
    await ready
      .getByRole("button", {
        name: "Delete Draft starter card templates",
        exact: true,
      })
      .click({ force: true });
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("0");

    // Drag card-1 from Backlog into the empty Ready column
    const backlog = page.getByTestId("column-col-backlog");
    const card1 = page.getByTestId("card-card-1");
    await dragCardToTarget(page, card1, ready);

    await expect(backlog.getByTestId("card-card-1")).toHaveCount(0);
    await expect(ready.getByTestId("card-card-1")).toBeVisible();
    await expect(page.getByTestId("column-count-col-backlog")).toHaveText("2");
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("1");

    // Reorder within Backlog: drag card-2 onto card-3
    await dragCardToTarget(
      page,
      backlog.getByTestId("card-card-2"),
      backlog.getByTestId("card-card-3")
    );
    const backlogTitles = await backlog
      .locator("article[data-testid^='card-'] h3")
      .allTextContents();
    expect(backlogTitles).toEqual([
      "Benchmark client bundle size",
      "Refine empty state typography",
    ]);

    if (!isMobile) {
      // Desktop fits all 5 columns at once: drag card-3 into In Progress over card-6
      const inProgress = page.getByTestId("column-col-in-progress");
      await dragCardToTarget(
        page,
        page.getByTestId("card-card-3"),
        page.getByTestId("card-card-6")
      );
      await expect(inProgress.getByTestId("card-card-3")).toBeVisible();
      await expect(page.getByTestId("column-count-col-backlog")).toHaveText(
        "1"
      );
      await expect(
        page.getByTestId("column-count-col-in-progress")
      ).toHaveText("3");
    }
  });

  test("does not persist state across reloads", async ({ page }) => {
    await page.goto("/");

    const backlog = page.getByTestId("column-col-backlog");
    await backlog.getByRole("button", { name: "Backlog", exact: true }).click();
    const input = backlog.getByLabel("Rename column");
    await input.fill("Temporary Name");
    await input.press("Enter");

    await expect(
      backlog.getByRole("heading", { level: 2, name: "Temporary Name" })
    ).toBeVisible();

    await page.reload();

    await expect(
      page
        .getByTestId("column-col-backlog")
        .getByRole("heading", { level: 2, name: "Backlog" })
    ).toBeVisible();
    await expect(page.getByText("11 cards")).toBeVisible();
  });
});
