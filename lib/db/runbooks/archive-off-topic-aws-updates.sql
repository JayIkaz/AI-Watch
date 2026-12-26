-- Moves AWS posts that are not about AI out of public.updates into the private
-- archive schema. Uses the same title terms as lib/ingestion/src/topic.ts.
--
-- Run it after release 1.6.3 is live. Earlier, the next ingestion run would
-- collect the most recent posts again. Posts someone has saved are kept.
-- Safe to run twice.
--
-- To undo:
--   insert into public.updates select * from archive.updates_off_topic_aws_20261226 on conflict do nothing;
begin;
create table if not exists archive.updates_off_topic_aws_20261226 (like public.updates including defaults);

with moved as (
  delete from public.updates u
  using public.vendors v
  where v.id = u.vendor_id
    and v.slug = 'aws-bedrock'
    and (u.title ~* '^amazon connect' or u.title !~* '\y(bedrock|agentcore|sagemaker|amazon nova|amazon q|kiro|strands|trainium|inferentia|claude|anthropic|openai|gpt|llama|mistral|deepseek|qwen|gemma|cohere|nemotron|ai|genai|generative|agentic|llms?|mcp|machine learning|foundation models?)\y')
    and not exists (select 1 from public.user_likes l where l.item_type = 'update' and l.item_id = u.id)
  returning u.*
)
insert into archive.updates_off_topic_aws_20261226 select * from moved;
commit;
