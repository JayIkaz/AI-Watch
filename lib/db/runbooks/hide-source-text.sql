-- Stops the public database key reading publishers' and vendors' own text.
-- The API server and ingestion connect with a role this does not affect, and
-- the site reads everything through the API. Safe to run twice.
--
-- Columns are granted by name, so a column added later is private until it is
-- added here.
--
-- To undo:
--   grant select on public.news_items, public.updates to anon, authenticated;
begin;
revoke select on public.news_items, public.updates from anon, authenticated;
grant select (id, title, summary, source_url, source_name, source_type, credibility_rating, credibility_reason,
  mentioned_vendors, published_at, detected_at, high_interest, deduplication_hash)
  on public.news_items to anon, authenticated;
grant select (id, title, summary, source_url, published_at, detected_at, vendor_id, category_id, confidence_score,
  flagged_for_review, high_impact, why_it_matters, deduplication_hash)
  on public.updates to anon, authenticated;
commit;
