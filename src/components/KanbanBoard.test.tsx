import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { KanbanBoard } from "./KanbanBoard";
import { INITIAL_COLUMNS } from "@/lib/kanban";

describe("KanbanBoard component", () => {
  it("renders all five columns and preloaded dummy cards", () => {
    render(<KanbanBoard />);

    expect(
      screen.getByRole("heading", { name: "Cadence" })
    ).toBeInTheDocument();

    for (const column of INITIAL_COLUMNS) {
      const section = screen.getByTestId(`column-${column.id}`);
      expect(section).toBeInTheDocument();
      expect(
        within(section).getByRole("heading", { name: column.title })
      ).toBeInTheDocument();

      for (const card of column.cards) {
        expect(within(section).getByText(card.title)).toBeInTheDocument();
        expect(within(section).getByText(card.details)).toBeInTheDocument();
      }
    }

    const totalCards = INITIAL_COLUMNS.reduce(
      (sum, c) => sum + c.cards.length,
      0
    );
    expect(screen.getByText(`${totalCards} cards`)).toBeInTheDocument();
  });

  it("allows renaming a column inline and supports Escape to cancel", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const backlogCol = screen.getByTestId("column-col-backlog");
    await user.click(
      within(backlogCol).getByRole("button", { name: "Backlog" })
    );

    const renameInput = within(backlogCol).getByLabelText("Rename column");
    await user.clear(renameInput);
    await user.type(renameInput, "Ideas{Escape}");

    expect(
      within(backlogCol).getByRole("heading", { name: "Backlog" })
    ).toBeInTheDocument();

    await user.click(
      within(backlogCol).getByRole("button", { name: "Backlog" })
    );
    const secondInput = within(backlogCol).getByLabelText("Rename column");
    await user.clear(secondInput);
    await user.type(secondInput, "Triage{Enter}");

    expect(
      within(backlogCol).getByRole("heading", { name: "Triage" })
    ).toBeInTheDocument();
  });

  it("adds a new card with title and details to a column", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const readyCol = screen.getByTestId("column-col-ready");
    await user.click(
      within(readyCol).getByRole("button", { name: "Add card to Ready" })
    );

    const submitButton = within(readyCol).getByRole("button", {
      name: "Add card",
    });
    expect(submitButton).toBeDisabled();

    await user.type(within(readyCol).getByLabelText("Card title"), "Ship MVP");
    await user.type(
      within(readyCol).getByLabelText("Card details"),
      "Verify drag-and-drop and responsive spacing."
    );
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    expect(within(readyCol).getByText("Ship MVP")).toBeInTheDocument();
    expect(
      within(readyCol).getByText("Verify drag-and-drop and responsive spacing.")
    ).toBeInTheDocument();
    expect(screen.getByTestId("column-count-col-ready")).toHaveTextContent(
      "3"
    );
  });

  it("deletes cards and renders empty state when a column becomes empty", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const readyCol = screen.getByTestId("column-col-ready");
    await user.click(
      within(readyCol).getByRole("button", {
        name: "Delete Finalize surface color tokens",
      })
    );
    await user.click(
      within(readyCol).getByRole("button", {
        name: "Delete Draft starter card templates",
      })
    );

    expect(screen.getByTestId("column-count-col-ready")).toHaveTextContent(
      "0"
    );
    expect(
      within(readyCol).getByText("Drop a card here or add one below")
    ).toBeInTheDocument();
  });
});
