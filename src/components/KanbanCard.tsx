"use client";

import type { HTMLAttributes } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import type { Card } from "@/lib/kanban";

interface CardSurfaceProps {
  card: Card;
  isOverlay?: boolean;
  isPlaceholder?: boolean;
  onDelete?: () => void;
  dragProps?: HTMLAttributes<HTMLDivElement>;
}

export function CardSurface({
  card,
  isOverlay = false,
  isPlaceholder = false,
  onDelete,
  dragProps,
}: CardSurfaceProps) {
  return (
    <div
      className={[
        "group relative rounded-xl border transition-all duration-150",
        isPlaceholder
          ? "border-dashed border-blue-400/80 bg-blue-50/40 opacity-55"
          : isOverlay
            ? "border-slate-300 bg-white shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5 rotate-[1.2deg] scale-[1.02] cursor-grabbing"
            : "border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]",
      ].join(" ")}
    >
      <div
        {...dragProps}
        className={[
          "flex items-start gap-2 rounded-xl p-3.5 touch-none focus:outline-none focus:ring-2 focus:ring-blue-500/35",
          isPlaceholder ? "invisible" : "",
          isOverlay ? "cursor-grabbing" : "cursor-grab active:cursor-grabbing",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-slate-300 group-hover:text-slate-400 transition-colors"
        >
          <GripVertical className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1 pr-6">
          <h3 className="text-[13.5px] font-semibold leading-snug text-slate-900 break-words">
            {card.title}
          </h3>
          {card.details ? (
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600 whitespace-pre-wrap break-words">
              {card.details}
            </p>
          ) : null}
        </div>
      </div>

      {onDelete && !isPlaceholder ? (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${card.title}`}
          title="Delete card"
          className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30 group-hover:opacity-100 max-sm:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

interface SortableCardProps {
  card: Card;
  columnId: string;
  onDelete: (columnId: string, cardId: string) => void;
}

export function SortableCard({ card, columnId, onDelete }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: "card",
      columnId,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      data-testid={
        isDragging ? `card-placeholder-${card.id}` : `card-${card.id}`
      }
    >
      <CardSurface
        card={card}
        isPlaceholder={isDragging}
        dragProps={{ ...attributes, ...listeners }}
        onDelete={() => onDelete(columnId, card.id)}
      />
    </article>
  );
}
