import Link from "next/link";
import type { Board } from "@/lib/types";

export function BoardCard({
  board,
  placeCount,
}: {
  board: Board;
  placeCount: number;
}) {
  const color = board.color ?? "#dd5c3a";
  return (
    <Link
      href={`/boards/${board.id}`}
      className="group block overflow-hidden rounded-2xl border bg-surface transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div
        className="flex h-28 items-center justify-center text-4xl"
        style={{ background: `linear-gradient(135deg, ${color}, ${color}88)` }}
      >
        <span className="drop-shadow-sm">{board.emoji ?? "📍"}</span>
      </div>
      <div className="p-4">
        <h3 className="font-semibold leading-tight">{board.title}</h3>
        {board.description && (
          <p className="mt-1 line-clamp-2 text-sm text-muted">
            {board.description}
          </p>
        )}
        <p className="mt-2 text-xs text-muted">
          {placeCount} {placeCount === 1 ? "place" : "places"}
        </p>
      </div>
    </Link>
  );
}
