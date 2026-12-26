-- Corrects the six Regulation & Policy entries, checked against sources on
-- 26 December 2026. The old text is copied to the private archive schema first.
-- Safe to run twice: the copy is only made once.
--
-- To undo:
--   update public.regulation_items r set (title, summary, why_it_matters, regulation_type, urgency, deadline_date,
--     deadline_label, source_url, source_name, last_verified)
--   = (select a.title, a.summary, a.why_it_matters, a.regulation_type, a.urgency, a.deadline_date,
--     a.deadline_label, a.source_url, a.source_name, a.last_verified
--     from archive.regulation_items_20261226 a where a.id = r.id);
begin;
create table if not exists archive.regulation_items_20261226 as table public.regulation_items;

update public.regulation_items set
  title = 'EU AI Act transparency rules now apply; high-risk rules postponed',
  summary = 'The EU AI Act''s transparency obligations (Article 50) have applied since 2 August 2026. They cover AI that interacts with people, AI-generated content and deepfakes. Generative AI systems already on the market before that date had until 2 December 2026 to add machine-readable marking. The high-risk rules were postponed and did not start in August.',
  why_it_matters = 'If you deploy a chatbot or publish AI-generated content for people in the EU, check which duties fall on you and ask your AI supplier how its output is marked.',
  regulation_type = 'legislation', urgency = 'enforcement_live',
  deadline_date = null, deadline_label = null,
  source_url = 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj', source_name = 'EUR-Lex',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'eu-ai-act-2026-obligations';

update public.regulation_items set
  title = 'EU postpones high-risk AI rules to December 2027',
  summary = 'The Digital Omnibus on AI was published on 24 July 2026 and is in force. Rules for stand-alone high-risk AI systems, such as those used in recruitment or credit scoring, now apply from 2 December 2027 instead of 2 August 2026. Rules for high-risk AI built into regulated products apply from 2 August 2028.',
  why_it_matters = 'You have more time, but the duties remain. Use it to find out which of your AI uses count as high-risk and what your suppliers can document.',
  regulation_type = 'legislation', urgency = 'deadline_approaching',
  deadline_date = '2027-12-02', deadline_label = 'EU AI Act rules for stand-alone high-risk AI apply',
  source_url = 'https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai', source_name = 'European Parliament',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'eu-digital-omnibus-ai';

update public.regulation_items set
  title = 'EU ban on AI for non-consensual intimate imagery and child sexual abuse material now applies',
  summary = 'Since 2 December 2026 the EU AI Act has prohibited AI systems used to generate non-consensual intimate imagery or child sexual abuse material. The ban was added by the Digital Omnibus on AI and also covers organisations that use such systems for those purposes.',
  why_it_matters = 'If you offer image or video generation to EU users, ask your supplier what safeguards are in place and keep the answer on file.',
  regulation_type = 'legislation', urgency = 'enforcement_live',
  deadline_date = null, deadline_label = null,
  source_url = 'https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai', source_name = 'European Parliament',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'eu-intimate-content-prohibition';

update public.regulation_items set
  title = 'Colorado replaces its AI Act: new law takes effect 1 January 2027',
  summary = 'Colorado repealed its 2024 AI Act (SB 24-205) before it took effect. The replacement, SB 26-189, covers automated decision-making technology used in consequential decisions such as employment, and takes effect on 1 January 2027. The Attorney General''s rules follow on 14 January 2027. His office has said it will take no enforcement action for the first three months, and a court order in a case brought by xAI also holds back enforcement.',
  why_it_matters = 'If you use automated decisions that affect people in Colorado, the duties start on 1 January even though enforcement is paused.',
  regulation_type = 'legislation', urgency = 'deadline_approaching',
  deadline_date = '2027-01-01', deadline_label = 'Colorado SB 26-189 takes effect',
  source_url = 'https://leg.colorado.gov/bill_files/116489/download', source_name = 'Colorado General Assembly',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'colorado-ai-act-enforcement';

update public.regulation_items set
  title = 'US executive order directs federal challenge to state AI laws',
  summary = 'President Trump signed an executive order on 11 December 2025 directing the Attorney General to set up a task force to challenge state AI laws in court. It also tells agencies to consider making some grants conditional on states not enforcing certain AI laws. It names Colorado''s law. The order does not itself cancel any state law.',
  why_it_matters = 'State AI laws still apply unless a court or Congress says otherwise. If you sell into the US, keep tracking them state by state.',
  regulation_type = 'executive_action', urgency = 'enforcement_live',
  deadline_date = null, deadline_label = null,
  source_url = 'https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/', source_name = 'White House',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'us-eo-state-preemption';

update public.regulation_items set
  title = 'NIST drafts version 2.0 of its AI risk framework; comments close 8 February 2027',
  summary = 'On 9 December 2026 the US standards agency NIST released a draft update to its 2023 AI Risk Management Framework, renamed the Super Intelligence Risk Management Framework 2.0. It remains voluntary, and public comments are open until 8 February 2027.',
  why_it_matters = 'If your AI policy or supplier questionnaires cite the NIST framework, expect the name and references to change once the draft is final.',
  regulation_type = 'standards', urgency = 'proposed_draft',
  deadline_date = '2027-02-08', deadline_label = 'Comments close on NIST''s draft risk framework 2.0',
  source_url = 'https://www.nist.gov/node/1914251', source_name = 'NIST',
  last_verified = '2026-12-26 21:30:00'
where deduplication_hash = 'nist-ai-rmf-update';

commit;
