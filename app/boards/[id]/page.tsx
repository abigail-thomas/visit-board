import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { PlaceCard } from "@/components/PlaceCard";
import { AddPlaceForm } from "@/components/AddPlaceForm";
import type { BoardPlace, Place, Tag } from "@/lib/types";

type BoardPlaceRow = {
  why_note: string | null;
  places: (Place & { place_tags: { tags: Tag }[] }) | null;
};

export default async function BoardDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("id", id)
    .single();

  if (!board) notFound();

  const { data: rows } = await supabase
    .from("board_places")
    .select("why_note, created_at, places(*, place_tags(tags(*)))")
    .eq("board_id", id)
    .order("created_at", { ascending: false })
    .overrideTypes<BoardPlaceRow[]>();

  const places: BoardPlace[] = (rows ?? [])
    .filter((r) => r.places)
    .map((r) => ({
      ...(r.places as Place),
      why_note: r.why_note,
      tags: (r.places!.place_tags ?? []).map((pt) => pt.tags),
    }));

  const color = board.color ?? "#dd5c3a";

  return (
    <>
      <AppHeader email={user?.email} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href="/"
          className="text-sm text-muted hover:text-foreground"
        >
          ← All boards
        </Link>

        <div className="mt-3 mb-6 flex items-center gap-4">
          <div
            className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl text-3xl"
            style={{ background: `linear-gradient(135deg, ${color}, ${color}88)` }}
          >
            {board.emoji ?? "📍"}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{board.title}</h1>
            {board.description && (
              <p className="mt-0.5 text-muted">{board.description}</p>
            )}
            <p className="mt-0.5 text-xs text-muted">
              {places.length} {places.length === 1 ? "place" : "places"}
            </p>
          </div>
        </div>

        <div className="masonry columns-1 sm:columns-2 lg:columns-3">
          <div className="mb-4">
            <AddPlaceForm boardId={id} />
          </div>
          {places.map((p) => (
            <PlaceCard key={p.id} place={p} />
          ))}
        </div>
      </main>
    </>
  );
}
