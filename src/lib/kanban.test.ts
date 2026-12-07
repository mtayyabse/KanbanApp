import { describe, expect, it } from "vitest";
import {
  INITIAL_COLUMNS,
  findColumnIdByItemId,
  kanbanReducer,
  type Column,
} from "./kanban";

function cloneInitial(): Column[] {
  return INITIAL_COLUMNS.map((col) => ({
    ...col,
    cards: col.cards.map((card) => ({ ...card })),
  }));
}

describe("INITIAL_COLUMNS", () => {
  it("contains exactly five fixed columns populated with dummy cards", () => {
    expect(INITIAL_COLUMNS).toHaveLength(5);
    for (const col of INITIAL_COLUMNS) {
      expect(col.title.length).toBeGreaterThan(0);
      expect(col.cards.length).toBeGreaterThan(0);
      for (const card of col.cards) {
        expect(card.title.length).toBeGreaterThan(0);
        expect(card.details.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("findColumnIdByItemId", () => {
  it("resolves both column ids and nested card ids", () => {
    const columns = cloneInitial();
    expect(findColumnIdByItemId(columns, "col-ready")).toBe("col-ready");
    expect(findColumnIdByItemId(columns, "card-6")).toBe("col-in-progress");
    expect(findColumnIdByItemId(columns, "missing-id")).toBeNull();
  });
});

describe("kanbanReducer", () => {
  it("renames an existing column and trims whitespace", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "RENAME_COLUMN",
      columnId: "col-backlog",
      title: "  Up Next  ",
    });

    expect(next[0].title).toBe("Up Next");
    expect(next).toHaveLength(5);
  });

  it("ignores blank column rename attempts", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "RENAME_COLUMN",
      columnId: "col-backlog",
      title: "   ",
    });

    expect(next).toBe(state);
    expect(next[0].title).toBe("Backlog");
  });

  it("adds a card with title and details to the target column", () => {
    const state = cloneInitial();
    const initialCount = state[1].cards.length;

    const next = kanbanReducer(state, {
      type: "ADD_CARD",
      columnId: "col-ready",
      id: "card-new",
      title: "  Write integration specs  ",
      details: "  Cover column rename and card lifecycle.  ",
    });

    expect(next[1].cards).toHaveLength(initialCount + 1);
    expect(next[1].cards.at(-1)).toEqual({
      id: "card-new",
      title: "Write integration specs",
      details: "Cover column rename and card lifecycle.",
    });
  });

  it("ignores adding a card with an empty title", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "ADD_CARD",
      columnId: "col-ready",
      title: "   ",
      details: "Details without title",
    });

    expect(next).toBe(state);
  });

  it("deletes a card from its column", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "DELETE_CARD",
      columnId: "col-backlog",
      cardId: "card-2",
    });

    expect(next[0].cards.map((c) => c.id)).toEqual(["card-1", "card-3"]);
  });

  it("reorders cards within the same column", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "MOVE_CARD",
      activeId: "card-1",
      overId: "card-3",
    });

    expect(next[0].cards.map((c) => c.id)).toEqual([
      "card-2",
      "card-3",
      "card-1",
    ]);
  });

  it("moves a card to a specific position in another column", () => {
    const state = cloneInitial();
    const next = kanbanReducer(state, {
      type: "MOVE_CARD",
      activeId: "card-1",
      overId: "card-5",
    });

    expect(next[0].cards.map((c) => c.id)).toEqual(["card-2", "card-3"]);
    expect(next[1].cards.map((c) => c.id)).toEqual([
      "card-4",
      "card-1",
      "card-5",
    ]);
  });

  it("moves a card onto an empty or hovered column container", () => {
    const state: Column[] = [
      {
        id: "col-1",
        title: "One",
        cards: [{ id: "c1", title: "Task 1", details: "Details 1" }],
      },
      {
        id: "col-2",
        title: "Two",
        cards: [],
      },
    ];

    const next = kanbanReducer(state, {
      type: "MOVE_CARD",
      activeId: "c1",
      overId: "col-2",
    });

    expect(next[0].cards).toEqual([]);
    expect(next[1].cards).toEqual([
      { id: "c1", title: "Task 1", details: "Details 1" },
    ]);
  });

  it("is a no-op when moving onto itself or unknown ids", () => {
    const state = cloneInitial();
    expect(
      kanbanReducer(state, {
        type: "MOVE_CARD",
        activeId: "card-1",
        overId: "card-1",
      })
    ).toBe(state);

    expect(
      kanbanReducer(state, {
        type: "MOVE_CARD",
        activeId: "unknown",
        overId: "card-1",
      })
    ).toBe(state);
  });
});
