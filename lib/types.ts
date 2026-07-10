export type Board = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  emoji: string | null;
  color: string | null;
  cover_url: string | null;
  created_at: string;
};

export type Place = {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  source_url: string | null;
  external_ref: string | null;
  photo_url: string | null;
  price_level: number | null;
  hours_text: string | null;
  created_by: string;
  created_at: string;
};

export type Tag = {
  id: string;
  owner_id: string;
  name: string;
  kind: "category" | "person" | "other";
  created_at: string;
};

/** A place as it appears on a board — includes the per-board "why it's cool" note. */
export type BoardPlace = Place & {
  why_note: string | null;
  tags: Tag[];
};

/** Preset board accent colors (warm, lifestyle palette). */
export const BOARD_COLORS = [
  "#dd5c3a", // terracotta
  "#c9843f", // amber
  "#7a8450", // olive
  "#3f7a7a", // teal
  "#6b6ab0", // periwinkle
  "#b0567f", // plum
] as const;
