"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

type AddPlaceResult = { ok: true; placeId: string } | { ok: false; error: string };

/**
 * Parse a comma-separated tag string. A leading "@" marks a person tag
 * ("@sarah" -> person "sarah"), everything else is a category.
 */
function parseTags(raw: string): { name: string; kind: "person" | "category" }[] {
  const seen = new Set<string>();
  const out: { name: string; kind: "person" | "category" }[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const isPerson = trimmed.startsWith("@");
    const name = (isPerson ? trimmed.slice(1) : trimmed).trim().toLowerCase();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, kind: isPerson ? "person" : "category" });
  }
  return out;
}

async function attachTags(
  supabase: SupabaseClient,
  ownerId: string,
  placeId: string,
  raw: string,
) {
  const parsed = parseTags(raw);
  if (parsed.length === 0) return;

  const { data: tagRows, error: tagErr } = await supabase
    .from("tags")
    .upsert(
      parsed.map((t) => ({ ...t, owner_id: ownerId })),
      { onConflict: "owner_id,name" },
    )
    .select("id");

  if (tagErr || !tagRows) return;

  await supabase
    .from("place_tags")
    .upsert(
      tagRows.map((t) => ({ place_id: placeId, tag_id: t.id })),
      { onConflict: "place_id,tag_id", ignoreDuplicates: true },
    );
}

/**
 * Creates a place, attaches it to a board with a "why it's cool" note,
 * and applies any tags. Used by both the board add form and global capture.
 */
export async function addPlaceToBoard(
  formData: FormData,
): Promise<AddPlaceResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const boardId = String(formData.get("board_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const whyNote = String(formData.get("why_note") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const sourceUrl = String(formData.get("source_url") ?? "").trim() || null;
  const photoUrl = String(formData.get("photo_url") ?? "").trim() || null;
  const rawTags = String(formData.get("tags") ?? "");

  if (!boardId) return { ok: false, error: "Pick a board" };
  if (!name) return { ok: false, error: "A name is required" };

  const { data: place, error: placeErr } = await supabase
    .from("places")
    .insert({
      name,
      address,
      source_url: sourceUrl,
      photo_url: photoUrl,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (placeErr) return { ok: false, error: placeErr.message };

  const { error: linkErr } = await supabase.from("board_places").insert({
    board_id: boardId,
    place_id: place.id,
    added_by: user.id,
    why_note: whyNote,
  });

  if (linkErr) return { ok: false, error: linkErr.message };

  await attachTags(supabase, user.id, place.id, rawTags);

  revalidatePath(`/boards/${boardId}`);
  revalidatePath("/discover");
  revalidatePath("/");
  return { ok: true, placeId: place.id };
}

export async function removePlaceFromBoard(boardId: string, placeId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("board_places")
    .delete()
    .eq("board_id", boardId)
    .eq("place_id", placeId);
  if (error) throw new Error(error.message);
  revalidatePath(`/boards/${boardId}`);
}

/**
 * Best-effort extraction of a place name / coords from a pasted link
 * (Google Maps full or short link, or any page with an og:title).
 * Runs server-side so it can follow redirects and read the HTML.
 */
export async function resolvePlaceFromUrl(url: string): Promise<{
  name?: string;
  address?: string;
  lat?: number;
  lng?: number;
}> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LoiterBot/1.0)" },
    });
    const finalUrl = res.url;
    const html = await res.text();

    const result: {
      name?: string;
      address?: string;
      lat?: number;
      lng?: number;
    } = {};

    // Coordinates from a Google Maps URL: .../@40.71,-73.94,17z
    const at = finalUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (at) {
      result.lat = parseFloat(at[1]);
      result.lng = parseFloat(at[2]);
    }

    // Name from /maps/place/<Name>/ segment
    const placeSeg = finalUrl.match(/\/maps\/place\/([^/@]+)/);
    if (placeSeg) {
      result.name = decodeURIComponent(placeSeg[1].replace(/\+/g, " ")).trim();
    }

    // Fallback: og:title / <title>
    if (!result.name) {
      const og = html.match(
        /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
      );
      const title = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const raw = og?.[1] ?? title?.[1];
      if (raw) {
        result.name = raw
          .replace(/\s*[-–|·].*$/, "")
          .replace(/ - Google Maps$/, "")
          .trim();
      }
    }

    return result;
  } catch {
    return {};
  }
}
