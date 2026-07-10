import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { CaptureForm } from "@/components/CaptureForm";

export default async function NewPlacePage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const { board } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: boards } = await supabase
    .from("boards")
    .select("id, title, emoji")
    .order("created_at", { ascending: false });

  return (
    <>
      <AppHeader email={user?.email} />
      <main className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-bold">Add a place</h1>
        <p className="mt-1 mb-6 text-muted">
          Paste a link or type a name. The trick is capturing{" "}
          <span className="font-medium text-foreground">why it&apos;s cool</span>{" "}
          while you still remember.
        </p>
        <CaptureForm boards={boards ?? []} defaultBoardId={board} />
      </main>
    </>
  );
}
