"use client";

import { useState } from "react";
import { createBoard } from "@/app/actions/boards";
import { BOARD_COLORS } from "@/lib/types";

const EMOJI_CHOICES = [
  "📍", "☕", "🍸", "🎶", "🌮", "🏞️", "💻", "🍜", "🎨", "🍺", "📚", "🌃",
];

export function NewBoardButton() {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<string>(BOARD_COLORS[0]);
  const [emoji, setEmoji] = useState<string>("📍");

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-muted transition hover:border-accent hover:text-accent"
      >
        <span className="text-3xl">＋</span>
        <span className="font-medium">New board</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border bg-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">New board</h2>
            <p className="mt-1 text-sm text-muted">
              e.g. &ldquo;Friday Night Live Music&rdquo; or &ldquo;Go Here with
              Sarah&rdquo;
            </p>

            <form action={createBoard} className="mt-4 space-y-4">
              <input type="hidden" name="color" value={color} />
              <input type="hidden" name="emoji" value={emoji} />

              <label className="block text-sm font-medium">
                Board name
                <input
                  name="title"
                  required
                  autoFocus
                  placeholder="Good Coffee Spots"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
                />
              </label>

              <label className="block text-sm font-medium">
                Description <span className="text-muted">(optional)</span>
                <input
                  name="description"
                  placeholder="Quiet places with good oat milk"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
                />
              </label>

              <div>
                <span className="text-sm font-medium">Icon</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {EMOJI_CHOICES.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setEmoji(e)}
                      className={`h-9 w-9 rounded-lg text-lg transition ${
                        emoji === e
                          ? "bg-accent-soft ring-2 ring-accent"
                          : "hover:bg-surface-2"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-sm font-medium">Color</span>
                <div className="mt-1 flex gap-2">
                  {BOARD_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      style={{ background: c }}
                      className={`h-8 w-8 rounded-full transition ${
                        color === c
                          ? "ring-2 ring-offset-2 ring-offset-surface"
                          : ""
                      }`}
                      aria-label={`Color ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:bg-surface-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:opacity-90"
                >
                  Create board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
