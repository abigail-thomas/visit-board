import Link from "next/link";

/** Top navigation bar shown on all signed-in pages. */
export function AppHeader({ email }: { email?: string | null }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Loiter<span className="text-accent">.</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-2"
          >
            Boards
          </Link>
          <Link
            href="/discover"
            className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-2"
          >
            Discover
          </Link>
          <Link
            href="/places/new"
            className="ml-1 rounded-lg bg-accent px-3 py-1.5 font-medium text-accent-fg hover:opacity-90"
          >
            ＋ Add place
          </Link>
          {email && (
            <form action="/auth/signout" method="post" className="ml-2">
              <button
                type="submit"
                title={`Sign out ${email}`}
                className="rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          )}
        </nav>
      </div>
    </header>
  );
}
