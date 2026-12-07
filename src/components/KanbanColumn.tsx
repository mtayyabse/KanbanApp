"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Check, Pencil, Plus, X } from "lucide-react";
import type { Column } from "@/lib/kanban";
import { SortableCard } from "./KanbanCard";

const COLUMN_ACCENTS = [
  "bg-slate-500",
  "bg-blue-600",
  "bg-amber-500",
  "bg-violet-600",
  "bg-emerald-600",
] as const;

interface KanbanColumnProps {
  column: Column;
  index: number;
  isDropTarget: boolean;
  onRenameColumn: (columnId: string, title: string) => void;
  onAddCard: (columnId: string, title: string, details: string) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
}

export function KanbanColumn({
  column,
  index,
  isDropTarget,
  onRenameColumn,
  onAddCard,
  onDeleteCard,
}: KanbanColumnProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);

  const [isAdding, setIsAdding] = useState(false);
  const [cardTitle, setCardTitle] = useState("");
  const [cardDetails, setCardDetails] = useState("");

  const { setNodeRef } = useDroppable({
    id: column.id,
    data: {
      type: "column",
      columnId: column.id,
    },
  });

  const accentClass = COLUMN_ACCENTS[index % COLUMN_ACCENTS.length];
  const cardIds = column.cards.map((card) => card.id);

  function startRename() {
    setTitleDraft(column.title);
    setIsRenaming(true);
  }

  function commitRename() {
    const trimmed = titleDraft.trim();
    if (trimmed) {
      onRenameColumn(column.id, trimmed);
    }
    setIsRenaming(false);
  }

  function handleRenameKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename();
    } else if (e.key === "Escape") {
      setTitleDraft(column.title);
      setIsRenaming(false);
    }
  }

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = cardTitle.trim();
    if (!trimmedTitle) {
      return;
    }
    onAddCard(column.id, trimmedTitle, cardDetails);
    setCardTitle("");
    setCardDetails("");
    setIsAdding(false);
  }

  function handleCancelAdd() {
    setCardTitle("");
    setCardDetails("");
    setIsAdding(false);
  }

  return (
    <section
      ref={setNodeRef}
      data-testid={`column-${column.id}`}
      aria-label={column.title}
      className={[
        "flex flex-col rounded-2xl border p-3 transition-colors duration-150 min-h-[26rem]",
        isDropTarget
          ? "border-blue-400/80 bg-blue-50/50 ring-2 ring-blue-500/20"
          : "border-slate-200/90 bg-slate-100/75",
      ].join(" ")}
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${accentClass}`}
          />
          {isRenaming ? (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={handleRenameKeyDown}
                aria-label="Rename column"
                autoFocus
                maxLength={40}
                className="w-full rounded-lg border border-blue-500 bg-white px-2 py-1 text-sm font-semibold text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitRename}
                aria-label="Save column name"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startRename}
              title="Click to rename column"
              className="group/title flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <h2 className="truncate text-[13.5px] font-semibold tracking-tight text-slate-800">
                {column.title}
              </h2>
              <Pencil
                aria-hidden="true"
                className="h-3 w-3 shrink-0 text-slate-400 opacity-0 transition-opacity group-hover/title:opacity-100"
              />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            data-testid={`column-count-${column.id}`}
            className="inline-flex min-w-6 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-600"
          >
            {column.cards.length}
          </span>
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            aria-label={`Add card to ${column.title}`}
            title={`Add card to ${column.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </header>

      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2.5">
          {column.cards.length === 0 && !isAdding ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/35 px-4 py-8 text-center">
              <p className="text-xs font-medium text-slate-400">
                Drop a card here or add one below
              </p>
            </div>
          ) : (
            column.cards.map((card) => (
              <SortableCard
                key={card.id}
                card={card}
                columnId={column.id}
                onDelete={onDeleteCard}
              />
            ))
          )}
        </div>
      </SortableContext>

      {isAdding ? (
        <form
          onSubmit={handleAddSubmit}
          className="mt-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
        >
          <input
            type="text"
            value={cardTitle}
            onChange={(e) => setCardTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                handleCancelAdd();
              }
            }}
            placeholder="Card title"
            aria-label="Card title"
            autoFocus
            maxLength={120}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[13px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <textarea
            value={cardDetails}
            onChange={(e) => setCardDetails(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                handleCancelAdd();
              }
            }}
            placeholder="Details..."
            aria-label="Card details"
            rows={2}
            maxLength={500}
            className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <div className="mt-2.5 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={handleCancelAdd}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={!cardTitle.trim()}
              className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Add card
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-transparent py-2 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200/80 hover:bg-white/80 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        >
          <Plus className="h-3.5 w-3.5" />
          Add card
        </button>
      )}
    </section>
  );
}
