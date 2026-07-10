-- Loiter core schema: profiles, boards, membership, places, board_places, tags.
-- Row-Level Security throughout. Membership checks go through SECURITY DEFINER
-- helper functions to avoid recursive RLS evaluation between boards <-> board_members.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now()
);

create table public.boards (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  description text,
  emoji       text,
  color       text,          -- accent color hex for the board cover
  cover_url   text,
  created_at  timestamptz not null default now()
);

create table public.board_members (
  board_id   uuid not null references public.boards (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null default 'editor' check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (board_id, user_id)
);

create table public.places (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  address      text,
  lat          double precision,
  lng          double precision,
  source_url   text,          -- where it was found (reddit / maps / IG link)
  external_ref text,          -- future: google place_id
  photo_url    text,
  price_level  int,           -- 0..4, optional
  hours_text   text,
  created_by   uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now()
);

-- A place can live on many boards; the "why it's cool" note is per board context.
create table public.board_places (
  board_id   uuid not null references public.boards (id) on delete cascade,
  place_id   uuid not null references public.places (id) on delete cascade,
  added_by   uuid references auth.users (id) on delete set null,
  why_note   text,
  created_at timestamptz not null default now(),
  primary key (board_id, place_id)
);

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  name       text not null,
  kind       text not null default 'category' check (kind in ('category', 'person', 'other')),
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table public.place_tags (
  place_id uuid not null references public.places (id) on delete cascade,
  tag_id   uuid not null references public.tags (id) on delete cascade,
  primary key (place_id, tag_id)
);

-- Helpful indexes for the common access paths.
create index board_members_user_idx on public.board_members (user_id);
create index board_places_place_idx on public.board_places (place_id);
create index board_places_board_idx on public.board_places (board_id);
create index places_created_by_idx on public.places (created_by);
create index place_tags_tag_idx on public.place_tags (tag_id);
create index tags_owner_idx on public.tags (owner_id);

-- ---------------------------------------------------------------------------
-- Access-check helper functions (SECURITY DEFINER -> bypass RLS internally)
-- ---------------------------------------------------------------------------

-- Membership-only check. Does NOT read the boards table, so it is safe to use
-- in the boards SELECT policy during INSERT ... RETURNING (a self-referential
-- subquery on boards would use the pre-insert snapshot and miss the new row).
create or replace function public.is_board_member(bid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.board_members m
    where m.board_id = bid and m.user_id = auth.uid()
  );
$$;

create or replace function public.can_access_board(bid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.boards b
    where b.id = bid and b.owner_id = auth.uid()
  ) or exists (
    select 1 from public.board_members m
    where m.board_id = bid and m.user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_board(bid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.boards b
    where b.id = bid and b.owner_id = auth.uid()
  ) or exists (
    select 1 from public.board_members m
    where m.board_id = bid and m.user_id = auth.uid()
      and m.role in ('owner', 'editor')
  );
$$;

create or replace function public.can_access_place(pid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.places p
    where p.id = pid and p.created_by = auth.uid()
  ) or exists (
    select 1 from public.board_places bp
    where bp.place_id = pid and public.can_access_board(bp.board_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- Triggers: auto-create profile + owner membership
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name',
                           split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_new_board()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.board_members (board_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger on_board_created
  after insert on public.boards
  for each row execute function public.handle_new_board();

-- ---------------------------------------------------------------------------
-- Grants (RLS still restricts rows; these grant table-level access to the role)
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles      enable row level security;
alter table public.boards        enable row level security;
alter table public.board_members enable row level security;
alter table public.places        enable row level security;
alter table public.board_places  enable row level security;
alter table public.tags          enable row level security;
alter table public.place_tags    enable row level security;

-- profiles: any signed-in user can read (to show collaborators); write only own row.
create policy "profiles readable by authenticated"
  on public.profiles for select to authenticated using (true);
create policy "insert own profile"
  on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "update own profile"
  on public.profiles for update to authenticated using (id = auth.uid());

-- boards
create policy "read accessible boards"
  on public.boards for select to authenticated
  using (owner_id = auth.uid() or public.is_board_member(id));
create policy "create own boards"
  on public.boards for insert to authenticated with check (owner_id = auth.uid());
create policy "editors update boards"
  on public.boards for update to authenticated using (public.can_edit_board(id));
create policy "owner deletes board"
  on public.boards for delete to authenticated using (owner_id = auth.uid());

-- board_members
create policy "read co-members"
  on public.board_members for select to authenticated using (public.can_access_board(board_id));
create policy "owner adds members"
  on public.board_members for insert to authenticated
  with check (exists (select 1 from public.boards b
                      where b.id = board_id and b.owner_id = auth.uid()));
create policy "owner or self removes membership"
  on public.board_members for delete to authenticated
  using (user_id = auth.uid()
         or exists (select 1 from public.boards b
                    where b.id = board_id and b.owner_id = auth.uid()));

-- places
-- Direct created_by check (works during INSERT ... RETURNING) plus a board-based
-- check that reads only board_places, never the places table itself.
create policy "read accessible places"
  on public.places for select to authenticated
  using (
    created_by = auth.uid()
    or exists (
      select 1 from public.board_places bp
      where bp.place_id = id and public.can_access_board(bp.board_id)
    )
  );
create policy "create own places"
  on public.places for insert to authenticated with check (created_by = auth.uid());
create policy "update own places"
  on public.places for update to authenticated using (created_by = auth.uid());
create policy "delete own places"
  on public.places for delete to authenticated using (created_by = auth.uid());

-- board_places
create policy "read board_places on accessible boards"
  on public.board_places for select to authenticated using (public.can_access_board(board_id));
create policy "editors add board_places"
  on public.board_places for insert to authenticated with check (public.can_edit_board(board_id));
create policy "editors update board_places"
  on public.board_places for update to authenticated using (public.can_edit_board(board_id));
create policy "editors remove board_places"
  on public.board_places for delete to authenticated using (public.can_edit_board(board_id));

-- tags (owner-scoped)
create policy "own tags all"
  on public.tags for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- place_tags: gated by ownership of the place being tagged
create policy "read place_tags for accessible places"
  on public.place_tags for select to authenticated using (public.can_access_place(place_id));
create policy "tag own places"
  on public.place_tags for insert to authenticated
  with check (exists (select 1 from public.places p
                      where p.id = place_id and p.created_by = auth.uid()));
create policy "untag own places"
  on public.place_tags for delete to authenticated
  using (exists (select 1 from public.places p
                 where p.id = place_id and p.created_by = auth.uid()));
