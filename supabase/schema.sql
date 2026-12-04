-- Community showcases: run this once in the Supabase dashboard (SQL editor).
-- Security lives here, not in the browser: the anon key in the site is public, and these
-- policies and column grants decide what anyone can read or change.

-- ---- People -------------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text not null unique,
  avatar_url text
);

-- A profile appears on first sign-in. The handle never includes the email address. The 8 characters of
-- the user id keep two people with the same name apart (a clash would make the sign-in fail).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, handle, avatar_url)
  values (
    new.id,
    left(lower(regexp_replace(coalesce(new.raw_user_meta_data->>'user_name', new.raw_user_meta_data->>'name', 'maker'), '[^a-zA-Z0-9]+', '-', 'g')), 30)
      || '-' || left(new.id::text, 8),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---- Showcases ----------------------------------------------------------------------------------

create table public.showcases (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  -- The settings file the editor makes (checked again by the viewer when it opens it).
  config jsonb not null check (jsonb_typeof(config) = 'object' and octet_length(config::text) < 200000),
  -- A few words about each keyboard for the gallery cards, so the list never loads whole configs.
  summary jsonb not null default '{}' check (
    octet_length(summary::text) < 4000
    and jsonb_typeof(summary) = 'object'
    and coalesce(jsonb_typeof(summary->'keyboards'), 'array') = 'array'
  ),
  hidden boolean not null default false, -- set by the site owner from the dashboard
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index showcases_newest on public.showcases (created_at desc) where not hidden;

create function public.showcases_before_write() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    -- One publish at a time per person, so two sent together can't both slip under the limit.
    perform pg_advisory_xact_lock(hashtextextended(new.owner::text, 0));
    if (select count(*) from public.showcases where owner = new.owner) >= 20 then
      raise exception 'You can publish up to 20 showcases. Delete one first.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end $$;

create trigger showcases_before_write before insert or update on public.showcases
  for each row execute function public.showcases_before_write();

alter table public.showcases enable row level security;
alter table public.profiles enable row level security;

create policy "anyone reads shown showcases, owners read their own"
  on public.showcases for select using (not hidden or owner = auth.uid());
create policy "owners add their own" on public.showcases for insert to authenticated
  with check (owner = auth.uid());
create policy "owners change their own" on public.showcases for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "owners delete their own" on public.showcases for delete to authenticated
  using (owner = auth.uid());
create policy "profiles are public" on public.profiles for select using (true);

-- Column grants: nobody can set `hidden` or change the owner or the slug (links stay stable).
revoke all on public.showcases from anon, authenticated;
grant select on public.showcases to anon, authenticated;
grant insert (slug, title, description, config, summary) on public.showcases to authenticated;
grant update (title, description, config, summary) on public.showcases to authenticated;
grant delete on public.showcases to authenticated;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;

-- ---- Reports ------------------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  showcase_id uuid not null references public.showcases on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  unique (showcase_id, reporter)
);

alter table public.reports enable row level security;
create policy "signed-in people report" on public.reports for insert to authenticated
  with check (reporter = auth.uid());
-- No select policy: reports are read from the dashboard only.
revoke all on public.reports from anon, authenticated;
grant insert (showcase_id, reason) on public.reports to authenticated;

-- ---- Taking something down (run from the SQL editor) ------------------------------------------
--   update public.showcases set hidden = true where slug = 'the-slug';
--   select s.slug, s.title, r.reason, r.created_at from public.reports r join public.showcases s on s.id = r.showcase_id order by r.created_at desc;
