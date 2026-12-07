export interface Card {
  id: string;
  title: string;
  details: string;
}

export interface Column {
  id: string;
  title: string;
  cards: Card[];
}

export type KanbanAction =
  | { type: "RENAME_COLUMN"; columnId: string; title: string }
  | {
      type: "ADD_CARD";
      columnId: string;
      title: string;
      details: string;
      id?: string;
    }
  | { type: "DELETE_CARD"; columnId: string; cardId: string }
  | { type: "MOVE_CARD"; activeId: string; overId: string };

export const INITIAL_COLUMNS: Column[] = [
  {
    id: "col-backlog",
    title: "Backlog",
    cards: [
      {
        id: "card-1",
        title: "Audit keyboard navigation",
        details:
          "Verify tab order, focus rings, and escape handling across interactive controls.",
      },
      {
        id: "card-2",
        title: "Refine empty state typography",
        details:
          "Adjust tracking and line height on secondary helper copy across narrow viewports.",
      },
      {
        id: "card-3",
        title: "Benchmark client bundle size",
        details:
          "Review chunk breakdown and keep third-party runtime overhead minimal.",
      },
    ],
  },
  {
    id: "col-ready",
    title: "Ready",
    cards: [
      {
        id: "card-4",
        title: "Finalize surface color tokens",
        details:
          "Lock in alabaster canvas, crisp card elevation, and cobalt focus accents.",
      },
      {
        id: "card-5",
        title: "Draft starter card templates",
        details:
          "Write concise, realistic copy for initial project board milestones.",
      },
    ],
  },
  {
    id: "col-in-progress",
    title: "In Progress",
    cards: [
      {
        id: "card-6",
        title: "Build drag-and-drop pipeline",
        details:
          "Wire pointer and keyboard sensors so cards glide cleanly across all five columns.",
      },
      {
        id: "card-7",
        title: "Tune card elevation states",
        details:
          "Calibrate resting hairline borders, hover lift, and active drag overlay depth.",
      },
    ],
  },
  {
    id: "col-review",
    title: "In Review",
    cards: [
      {
        id: "card-8",
        title: "Inline column renaming",
        details:
          "Click any column heading to edit in place with Enter to save and Escape to revert.",
      },
      {
        id: "card-9",
        title: "Contrast and legibility pass",
        details:
          "Confirm muted metadata and delete controls remain accessible without visual clutter.",
      },
    ],
  },
  {
    id: "col-done",
    title: "Done",
    cards: [
      {
        id: "card-10",
        title: "Scaffold Next.js workspace",
        details:
          "Configured App Router, TypeScript strict mode, and Tailwind CSS v4 tokens.",
      },
      {
        id: "card-11",
        title: "Set up automated test suite",
        details:
          "Established Vitest component tests and Playwright end-to-end verification.",
      },
    ],
  },
];

export function findColumnIdByItemId(
  columns: Column[],
  itemId: string
): string | null {
  for (const column of columns) {
    if (column.id === itemId) {
      return column.id;
    }
    if (column.cards.some((card) => card.id === itemId)) {
      return column.id;
    }
  }
  return null;
}

function moveCard(
  columns: Column[],
  activeId: string,
  overId: string
): Column[] {
  if (activeId === overId) {
    return columns;
  }

  const sourceColumnId = findColumnIdByItemId(columns, activeId);
  const targetColumnId = findColumnIdByItemId(columns, overId);

  if (!sourceColumnId || !targetColumnId) {
    return columns;
  }

  const sourceColumn = columns.find((col) => col.id === sourceColumnId)!;
  const targetColumn = columns.find((col) => col.id === targetColumnId)!;

  const activeIndex = sourceColumn.cards.findIndex(
    (card) => card.id === activeId
  );
  if (activeIndex === -1) {
    return columns;
  }

  const movingCard = sourceColumn.cards[activeIndex];
  const isOverColumn = targetColumnId === overId;

  if (sourceColumnId === targetColumnId) {
    const targetIndex = isOverColumn
      ? targetColumn.cards.length - 1
      : targetColumn.cards.findIndex((card) => card.id === overId);

    if (targetIndex === -1 || activeIndex === targetIndex) {
      return columns;
    }

    const reordered = [...sourceColumn.cards];
    reordered.splice(activeIndex, 1);
    reordered.splice(targetIndex, 0, movingCard);

    return columns.map((col) =>
      col.id === sourceColumnId ? { ...col, cards: reordered } : col
    );
  }

  const nextSourceCards = sourceColumn.cards.filter(
    (card) => card.id !== activeId
  );
  const overCardIndex = isOverColumn
    ? targetColumn.cards.length
    : targetColumn.cards.findIndex((card) => card.id === overId);
  const insertIndex =
    overCardIndex === -1 ? targetColumn.cards.length : overCardIndex;

  const nextTargetCards = [...targetColumn.cards];
  nextTargetCards.splice(insertIndex, 0, movingCard);

  return columns.map((col) => {
    if (col.id === sourceColumnId) {
      return { ...col, cards: nextSourceCards };
    }
    if (col.id === targetColumnId) {
      return { ...col, cards: nextTargetCards };
    }
    return col;
  });
}

export function kanbanReducer(
  columns: Column[],
  action: KanbanAction
): Column[] {
  switch (action.type) {
    case "RENAME_COLUMN": {
      const nextTitle = action.title.trim();
      if (!nextTitle) {
        return columns;
      }
      return columns.map((col) =>
        col.id === action.columnId ? { ...col, title: nextTitle } : col
      );
    }

    case "ADD_CARD": {
      const nextTitle = action.title.trim();
      if (!nextTitle) {
        return columns;
      }
      const nextDetails = action.details.trim();
      const newCard: Card = {
        id: action.id ?? crypto.randomUUID(),
        title: nextTitle,
        details: nextDetails,
      };
      return columns.map((col) =>
        col.id === action.columnId
          ? { ...col, cards: [...col.cards, newCard] }
          : col
      );
    }

    case "DELETE_CARD": {
      return columns.map((col) =>
        col.id === action.columnId
          ? {
              ...col,
              cards: col.cards.filter((card) => card.id !== action.cardId),
            }
          : col
      );
    }

    case "MOVE_CARD": {
      return moveCard(columns, action.activeId, action.overId);
    }
  }
}
