"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addPlaceToBoard } from "@/app/actions/places";

export function AddPlaceForm({ boardId }: { boardId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await addPlaceToBoard(new FormData(e.currentTarget));
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    formRef.current?.reset();
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-muted transition hover:border-accent hover:text-accent"
      >
        <span className="text-3xl">＋</span>
        <span className="font-medium">Add a place</span>
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="space-y-3 rounded-2xl border bg-surface p-4"
    >
      <input type="hidden" name="board_id" value={boardId} />

      <input
        name="name"
        required
        autoFocus
        placeholder="Place name"
        className="w-full rounded-lg border bg-background px-3 py-2 font-medium outline-none focus:ring-2 focus:ring-ring"
      />
      <textarea
        name="why_note"
        rows={2}
        placeholder="Why it's cool — the thing you'll forget otherwise"
        className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      <input
        name="address"
        placeholder="Address or neighborhood (optional)"
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      <input
        name="source_url"
        placeholder="Link — Maps, Reddit, IG (optional)"
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      <input
        name="tags"
        placeholder="Tags: coffee, wifi, @sarah  (@ = a person)"
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      {error && <p className="text-sm text-accent">{error}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-surface-2"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save place"}
        </button>
      </div>
    </form>
  );
}
