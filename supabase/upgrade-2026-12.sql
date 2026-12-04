-- Brings a database made from an earlier schema.sql up to date. Run it once in the Supabase SQL editor.
-- A database made from the current schema.sql already has all of this and doesn't need it.

-- New people get 8 characters of their user id in their handle instead of 4, so two people with the
-- same name can't clash and fail to sign in. Existing handles stay as they are.
create or replace function public.handle_new_user() returns trigger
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

-- Two publishes sent at once can no longer both get past the 20-showcase limit.
create or replace function public.showcases_before_write() returns trigger language plpgsql as $$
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

-- A gallery card's summary must be an object whose keyboards are a list. `not valid` checks new and
-- changed showcases only, so a bad row already saved doesn't stop this from running; find any with:
--   select slug from public.showcases where jsonb_typeof(summary) <> 'object'
--     or coalesce(jsonb_typeof(summary->'keyboards'), 'array') <> 'array';
alter table public.showcases drop constraint if exists showcases_summary_shape;
alter table public.showcases add constraint showcases_summary_shape check (
  jsonb_typeof(summary) = 'object'
  and coalesce(jsonb_typeof(summary->'keyboards'), 'array') = 'array'
) not valid;
