"use client";

import { useReducer, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  INITIAL_COLUMNS,
  findColumnIdByItemId,
  kanbanReducer,
  type Card,
} from "@/lib/kanban";
import { CardSurface } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";

export function KanbanBoard() {
  const [columns, dispatch] = useReducer(kanbanReducer, INITIAL_COLUMNS);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [overColumnId, setOverColumnId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeCard: Card | null = activeCardId
    ? columns
        .flatMap((col) => col.cards)
        .find((card) => card.id === activeCardId) ?? null
    : null;

  const totalCards = columns.reduce((sum, col) => sum + col.cards.length, 0);

  const collisionDetection: CollisionDetection = (args) => {
    const pointerHits = pointerWithin(args);
    if (pointerHits.length > 0) {
      const cardHits = pointerHits.filter(
        ({ id }) => !columns.some((col) => col.id === id)
      );
      return cardHits.length > 0 ? cardHits : pointerHits;
    }
    return closestCorners(args);
  };

  function handleDragStart(event: DragStartEvent) {
    setActiveCardId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) {
      setOverColumnId(null);
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeColId = findColumnIdByItemId(columns, activeId);
    const overColId = findColumnIdByItemId(columns, overId);

    setOverColumnId(overColId);

    if (!activeColId || !overColId || activeColId === overColId) {
      return;
    }

    dispatch({
      type: "MOVE_CARD",
      activeId,
      overId,
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCardId(null);
    setOverColumnId(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId !== overId) {
      dispatch({
        type: "MOVE_CARD",
        activeId,
        overId,
      });
    }
  }

  function handleDragCancel() {
    setActiveCardId(null);
    setOverColumnId(null);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4.5 w-4.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M5 6v12" />
                <path d="M12 6v8" />
                <path d="M19 6v10" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                Cadence
              </h1>
              <p className="text-xs text-slate-500">
                Five-stage delivery board
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-slate-200/90 bg-slate-50 px-3 py-1 font-mono text-xs font-medium tabular-nums text-slate-600">
              {totalCards} {totalCards === 1 ? "card" : "cards"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
        <DndContext
          id="cadence-dnd-context"
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="board-scroll grid flex-1 grid-flow-col auto-cols-[276px] gap-4 overflow-x-auto pb-4 lg:grid-flow-row lg:grid-cols-5 lg:auto-cols-auto lg:overflow-visible">
            {columns.map((column, index) => (
              <KanbanColumn
                key={column.id}
                column={column}
                index={index}
                isDropTarget={overColumnId === column.id && activeCardId !== null}
                onRenameColumn={(columnId, title) =>
                  dispatch({ type: "RENAME_COLUMN", columnId, title })
                }
                onAddCard={(columnId, title, details) =>
                  dispatch({ type: "ADD_CARD", columnId, title, details })
                }
                onDeleteCard={(columnId, cardId) =>
                  dispatch({ type: "DELETE_CARD", columnId, cardId })
                }
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard ? <CardSurface card={activeCard} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
