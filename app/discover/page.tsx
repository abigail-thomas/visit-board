import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { DiscoverClient, type DiscoverPlace } from "@/components/DiscoverClient";

type Row = {
  id: string;
  name: string;
  address: string | null;
  source_url: string | null;
  photo_url: string | null;
  place_tags: { tags: { name: string; kind: string } | null }[];
  board_places: {
    why_note: string | null;
    boards: { id: string; title: string; emoji: string | null } | null;
  }[];
};

export default async function DiscoverPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: rows } = await supabase
    .from("places")
    .select(
      "id, name, address, source_url, photo_url, place_tags(tags(name, kind)), board_places(why_note, boards(id, title, emoji))",
    )
    .order("created_at", { ascending: false })
    .overrideTypes<Row[]>();

  const places: DiscoverPlace[] = (rows ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    address: r.address,
    source_url: r.source_url,
    photo_url: r.photo_url,
    note: r.board_places.find((bp) => bp.why_note)?.why_note ?? null,
    tags: r.place_tags.map((pt) => pt.tags).filter((t): t is { name: string; kind: string } => !!t),
    boards: r.board_places
      .map((bp) => bp.boards)
      .filter((b): b is { id: string; title: string; emoji: string | null } => !!b),
  }));

  return (
    <>
      <AppHeader email={user?.email} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-5">
          <h1 className="text-2xl font-bold">Discover</h1>
          <p className="mt-1 text-muted">
            Everything you&apos;ve saved, in one place. Tap a person or vibe to
            build tonight&apos;s shortlist.
          </p>
        </div>
        <DiscoverClient places={places} />
      </main>
    </>
  );
}
