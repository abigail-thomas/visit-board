import type { BoardPlace } from "@/lib/types";

export function PlaceCard({ place }: { place: BoardPlace }) {
  const mapsHref =
    place.source_url ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      place.address ? `${place.name} ${place.address}` : place.name,
    )}`;

  return (
    <div className="overflow-hidden rounded-2xl border bg-surface">
      {place.photo_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={place.photo_url}
          alt={place.name}
          className="w-full object-cover"
        />
      )}
      <div className="p-4">
        <h3 className="font-semibold leading-tight">{place.name}</h3>

        {place.why_note && (
          <p className="mt-2 text-sm text-foreground/90">{place.why_note}</p>
        )}

        {place.address && (
          <p className="mt-2 text-xs text-muted">{place.address}</p>
        )}

        {place.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {place.tags.map((t) => (
              <span
                key={t.id}
                className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted"
              >
                {t.kind === "person" ? "👤 " : "#"}
                {t.name}
              </span>
            ))}
          </div>
        )}

        <a
          href={mapsHref}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block text-xs font-medium text-accent hover:underline"
        >
          Open in Maps ↗
        </a>
      </div>
    </div>
  );
}
