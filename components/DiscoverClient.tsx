"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type DiscoverPlace = {
  id: string;
  name: string;
  address: string | null;
  source_url: string | null;
  photo_url: string | null;
  note: string | null;
  tags: { name: string; kind: string }[];
  boards: { id: string; title: string; emoji: string | null }[];
};

function mapsHref(p: DiscoverPlace) {
  return (
    p.source_url ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      p.address ? `${p.name} ${p.address}` : p.name,
    )}`
  );
}

export function DiscoverClient({ places }: { places: DiscoverPlace[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Set<string>>(new Set());

  // Distinct tags across the library, people first.
  const allTags = useMemo(() => {
    const map = new Map<string, { name: string; kind: string }>();
    for (const p of places)
      for (const t of p.tags) if (!map.has(t.name)) map.set(t.name, t);
    return [...map.values()].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "person" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [places]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      // All selected tags must be present (AND) — "coffee AND @sarah".
      for (const tag of active) if (!p.tags.some((t) => t.name === tag)) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.address ?? "",
        p.note ?? "",
        ...p.tags.map((t) => t.name),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [places, query, active]);

  function toggle(tag: string) {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search places, notes, neighborhoods…"
        className="w-full rounded-lg border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
      />

      {allTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allTags.map((t) => {
            const on = active.has(t.name);
            return (
              <button
                key={t.name}
                onClick={() => toggle(t.name)}
                className={`rounded-full px-3 py-1 text-sm transition ${
                  on
                    ? "bg-accent text-accent-fg"
                    : "bg-surface-2 text-muted hover:text-foreground"
                }`}
              >
                {t.kind === "person" ? "👤 " : "#"}
                {t.name}
              </button>
            );
          })}
          {active.size > 0 && (
            <button
              onClick={() => setActive(new Set())}
              className="rounded-full px-3 py-1 text-sm text-muted underline hover:text-foreground"
            >
              Clear
            </button>
          )}
        </div>
      )}

      <p className="mt-4 text-sm text-muted">
        {filtered.length} {filtered.length === 1 ? "place" : "places"}
        {active.size > 0 || query ? " match" : " total"}
      </p>

      <div className="masonry mt-3 columns-1 sm:columns-2 lg:columns-3">
        {filtered.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-2xl border bg-surface">
            {p.photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photo_url} alt={p.name} className="w-full object-cover" />
            )}
            <div className="p-4">
              <h3 className="font-semibold leading-tight">{p.name}</h3>
              {p.note && (
                <p className="mt-2 text-sm text-foreground/90">{p.note}</p>
              )}
              {p.address && (
                <p className="mt-2 text-xs text-muted">{p.address}</p>
              )}
              {p.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.tags.map((t) => (
                    <span
                      key={t.name}
                      className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted"
                    >
                      {t.kind === "person" ? "👤 " : "#"}
                      {t.name}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {p.boards.map((b) => (
                  <Link
                    key={b.id}
                    href={`/boards/${b.id}`}
                    className="rounded-full bg-surface-2 px-2 py-0.5 text-muted hover:text-foreground"
                  >
                    {b.emoji ? `${b.emoji} ` : ""}
                    {b.title}
                  </Link>
                ))}
                <a
                  href={mapsHref(p)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-accent hover:underline"
                >
                  Maps ↗
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {places.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed bg-surface/50 p-6 text-sm text-muted">
          Nothing saved yet. Add places to your boards and they&apos;ll all be
          searchable here.
        </div>
      )}
    </div>
  );
}
