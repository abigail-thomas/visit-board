"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addPlaceToBoard, resolvePlaceFromUrl } from "@/app/actions/places";
import { createClient } from "@/lib/supabase/client";

type BoardOption = { id: string; title: string; emoji: string | null };

export function CaptureForm({
  boards,
  defaultBoardId,
}: {
  boards: BoardOption[];
  defaultBoardId?: string;
}) {
  const router = useRouter();
  const [sourceUrl, setSourceUrl] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [whyNote, setWhyNote] = useState("");
  const [tags, setTags] = useState("");
  const [boardId, setBoardId] = useState(defaultBoardId ?? boards[0]?.id ?? "");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("place-photos")
      .upload(path, file, { upsert: false });
    if (upErr) {
      setUploading(false);
      setError(`Photo upload failed: ${upErr.message}`);
      return;
    }
    const { data } = supabase.storage.from("place-photos").getPublicUrl(path);
    setPhotoUrl(data.publicUrl);
    setUploading(false);
  }

  async function onFetch() {
    if (!sourceUrl.trim()) return;
    setFetching(true);
    setError(null);
    const info = await resolvePlaceFromUrl(sourceUrl.trim());
    setFetching(false);
    if (info.name && !name) setName(info.name);
    if (info.address && !address) setAddress(info.address);
    if (!info.name) setError("Couldn't read that link — just type the name.");
  }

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
    router.push(`/boards/${boardId}`);
    router.refresh();
  }

  if (boards.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed bg-surface/50 p-6 text-sm text-muted">
        Create a board first, then you can save places into it.
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="board_id" value={boardId} />
      <input type="hidden" name="photo_url" value={photoUrl} />

      {/* Paste-a-link (the fast path) */}
      <div>
        <label className="text-sm font-medium">Paste a link</label>
        <div className="mt-1 flex gap-2">
          <input
            name="source_url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Google Maps, Reddit, Instagram…"
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={onFetch}
            disabled={fetching || !sourceUrl.trim()}
            className="whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium hover:bg-surface-2 disabled:opacity-50"
          >
            {fetching ? "Reading…" : "Auto-fill"}
          </button>
        </div>
      </div>

      <label className="block text-sm font-medium">
        Name
        <input
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Place name"
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 font-medium outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="block text-sm font-medium">
        Why it&apos;s cool
        <textarea
          name="why_note"
          rows={2}
          value={whyNote}
          onChange={(e) => setWhyNote(e.target.value)}
          placeholder="The thing you'll forget otherwise"
          className="mt-1 w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="block text-sm font-medium">
        Address <span className="text-muted">(optional)</span>
        <input
          name="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Neighborhood or full address"
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <label className="block text-sm font-medium">
        Tags <span className="text-muted">(comma separated, @ = a person)</span>
        <input
          name="tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="coffee, wifi, @sarah"
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <div>
        <label className="text-sm font-medium">
          Photo <span className="text-muted">(optional)</span>
        </label>
        <div className="mt-1 flex items-center gap-3">
          <label className="cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium hover:bg-surface-2">
            {uploading ? "Uploading…" : photoUrl ? "Change photo" : "Choose photo"}
            <input
              type="file"
              accept="image/*"
              onChange={onPhoto}
              className="hidden"
            />
          </label>
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt="preview"
              className="h-12 w-12 rounded-lg object-cover"
            />
          )}
        </div>
      </div>

      <label className="block text-sm font-medium">
        Save to board
        <select
          value={boardId}
          onChange={(e) => setBoardId(e.target.value)}
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.emoji ? `${b.emoji} ` : ""}
              {b.title}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="text-sm text-accent">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-accent px-4 py-2.5 font-medium text-accent-fg hover:opacity-90 disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save place"}
      </button>
    </form>
  );
}
