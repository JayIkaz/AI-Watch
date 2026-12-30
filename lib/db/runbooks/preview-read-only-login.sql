-- Creates a database login for Vercel previews of the API. It can read the
-- public feed and the collection status, and nothing else: it cannot change
-- data, and it cannot read accounts, subscribers or the weekly brief.
-- Safe to run twice. The steps around it are in docs/preview-database.md.
--
-- The login is created without a password, so it cannot be used until you set
-- one. Never add the password to this file.
--
-- A table added later is hidden from previews until it is added here.
--
-- To undo:
--   drop owned by aiwatch_preview;
--   drop role aiwatch_preview;
begin;

do $$
begin
  if not exists (select from pg_roles where rolname = 'aiwatch_preview') then
    create role aiwatch_preview login noinherit connection limit 10;
  end if;
end $$;

-- A second safeguard. The missing write grants are what stop changes.
alter role aiwatch_preview set default_transaction_read_only = on;

grant usage on schema public to aiwatch_preview;

do $$
declare
  t text;
begin
  foreach t in array array[
    'vendors', 'vendor_aliases', 'categories', 'updates',
    'news_items', 'news_item_vendors', 'news_sources',
    'regulation_items', 'ingestion_sources', 'ingestion_runs'
  ] loop
    execute format('grant select on public.%I to aiwatch_preview', t);
    execute format('drop policy if exists preview_read on public.%I', t);
    execute format('create policy preview_read on public.%I for select to aiwatch_preview using (true)', t);
  end loop;
end $$;

commit;
