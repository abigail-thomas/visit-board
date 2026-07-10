import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { BoardCard } from "@/components/BoardCard";
import { NewBoardButton } from "@/components/NewBoardButton";
import type { Board } from "@/lib/types";

type BoardRow = Board & { board_places: { count: number }[] };

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: boards } = await supabase
    .from("boards")
    .select("*, board_places(count)")
    .order("created_at", { ascending: false })
    .overrideTypes<BoardRow[]>();

  const rows = boards ?? [];

  return (
    <>
      <AppHeader email={user?.email} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Your boards</h1>
          <p className="mt-1 text-muted">
            Collections of places, grouped however makes sense to you.
          </p>
        </div>

        {rows.length === 0 && (
          <div className="mb-6 rounded-2xl border border-dashed bg-surface/50 p-6 text-sm text-muted">
            No boards yet. Create your first one — maybe{" "}
            <span className="font-medium text-foreground">
              &ldquo;Good Coffee Spots&rdquo;
            </span>{" "}
            or{" "}
            <span className="font-medium text-foreground">
              &ldquo;Friday Night Live Music&rdquo;
            </span>
            .
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((b) => (
            <BoardCard
              key={b.id}
              board={b}
              placeCount={b.board_places?.[0]?.count ?? 0}
            />
          ))}
          <NewBoardButton />
        </div>
      </main>
    </>
  );
}
