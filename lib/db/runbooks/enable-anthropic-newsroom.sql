-- Points Anthropic at its newsroom page and turns the source back on.
-- Run AFTER release 1.3.0 is merged: older code treats every source as RSS and
-- would record an error. Safe to run twice.
--
-- To undo:
--   update public.ingestion_sources set active = false
--   where url = 'https://www.anthropic.com/news';
update public.ingestion_sources s
set source_type = 'listing',
    url = 'https://www.anthropic.com/news',
    active = true,
    last_error = null,
    last_error_at = null
from public.vendors v
where v.id = s.vendor_id
  and v.slug = 'anthropic'
  and s.url in ('https://www.anthropic.com/rss.xml', 'https://www.anthropic.com/news');
