-- Adds four UK entries to Regulation & Policy and gives the US executive order
-- the "In effect" status. Facts checked on 26 December 2026.
--
-- Run it only after release 1.7.0 is live. The earlier site does not know the
-- in_effect status, and the page would fail to load. Safe to run twice.
--
-- To undo:
--   delete from public.regulation_items where deduplication_hash in
--     ('uk-automated-decisions', 'uk-cma-ai-agents', 'uk-chatbots-online-safety', 'uk-copyright-ai-training');
--   update public.regulation_items set urgency = 'enforcement_live' where deduplication_hash = 'us-eo-state-preemption';
begin;
insert into public.regulation_items (deduplication_hash, title, summary, why_it_matters, regulation_type, jurisdiction,
  urgency, deadline_date, deadline_label, source_url, source_name, affected_vendors, relevance, last_verified)
values
('uk-automated-decisions',
  'UK rules on automated decisions are in force, with final ICO guidance',
  'Since 5 February 2026, UK data protection law has allowed wider use of automated decisions, with safeguards. If a decision with a legal or similarly significant effect is made without meaningful human involvement, people must be told about it and be able to comment, ask for human intervention and contest it. The data protection regulator published final guidance in December 2026 and must also write a statutory code on AI.',
  'Check any AI that screens job applicants, sets prices for individuals or approves customers. If nobody meaningfully reviews the outcome, these safeguards are likely to apply.',
  'legislation', 'uk', 'in_effect', null, null,
  'https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/12/organisations-urged-to-check-whether-they-are-making-automated-decisions/', 'ICO', array[]::text[], 0.95, '2026-12-26 21:45:00'),
('uk-cma-ai-agents',
  'UK: businesses are responsible for what their AI agents tell customers',
  'Guidance from the Competition and Markets Authority, updated on 30 October 2026, says a business is responsible for its AI agent as it is for an employee, even if another company supplies the agent. Businesses should label agents that could be mistaken for a person and check regularly that they work properly. Breaking consumer law can lead to a fine of up to 10% of worldwide turnover.',
  'If an AI agent answers customers or handles refunds for you, name someone to review what it says, and check the supplier''s compliance before you buy.',
  'guidance', 'uk', 'in_effect', null, null,
  'https://www.gov.uk/government/publications/complying-with-consumer-law-when-using-ai-agents', 'Competition and Markets Authority', array[]::text[], 0.93, '2026-12-26 21:45:00'),
('uk-chatbots-online-safety',
  'UK consults on bringing more AI chatbots under online safety law',
  'The government proposes to extend the Online Safety Act''s illegal content duties to AI chatbots that are not already covered. The consultation opened on 8 December 2026 and closes at 11:59pm on 26 January 2027. Internal business chatbots, stand-alone customer service chatbots and services mainly for business use are among the proposed exclusions. Regulations are planned for 2027.',
  'If you offer the public a chatbot that goes beyond customer service, check whether the proposals would cover it and respond before the deadline.',
  'legislation', 'uk', 'proposed_draft', '2027-01-26', 'UK consultation on AI chatbots closes',
  'https://www.gov.uk/government/consultations/ai-chatbots-closing-gaps-and-updating-the-online-safety-acts-illegal-content-duties', 'GOV.UK', array['openai','anthropic','google','meta','microsoft','mistral']::text[], 0.88, '2026-12-26 21:45:00'),
('uk-copyright-ai-training',
  'UK copyright law is unchanged for AI training',
  'In its report of 18 March 2026 the government said a broad copyright exception for AI training, with an opt-out for rights holders, is no longer its preferred option. It has not chosen a replacement and is gathering more evidence, so existing copyright law continues to apply.',
  'If you train or fine-tune models on other people''s content in the UK, do not count on a new exception. Ask suppliers what their models were trained on and whether they cover copyright claims.',
  'legislation', 'uk', 'in_effect', null, null,
  'https://www.gov.uk/government/publications/report-and-impact-assessment-on-copyright-and-artificial-intelligence/report-on-copyright-and-artificial-intelligence', 'GOV.UK', array['openai','anthropic','google','meta','stability-ai']::text[], 0.85, '2026-12-26 21:45:00')
on conflict (deduplication_hash) do nothing;

update public.regulation_items set urgency = 'in_effect' where deduplication_hash = 'us-eo-state-preemption';
commit;
