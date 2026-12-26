import { db, regulationItemsTable, type InsertRegulationItem } from "@workspace/db";

// Six items previously hardcoded in artifacts/aiwatch/src/data/regulations.ts,
// and four UK items added in 1.7.0. The first six items' original static `id`
// strings are reused as the deduplication hash so this script is safe to
// re-run without creating duplicates, and so a future ingestion pipeline
// can recognise these as already-seeded.
const regulations: (InsertRegulationItem & { deduplicationHash: string })[] = [
  {
    deduplicationHash: "eu-ai-act-2026-obligations",
    title: "EU AI Act transparency rules now apply; high-risk rules postponed",
    summary:
      "The EU AI Act's transparency obligations (Article 50) have applied since 2 August 2026. They cover AI that interacts with people, AI-generated content and deepfakes. Generative AI systems already on the market before that date had until 2 December 2026 to add machine-readable marking. The high-risk rules were postponed and did not start in August.",
    whyItMatters:
      "If you deploy a chatbot or publish AI-generated content for people in the EU, check which duties fall on you and ask your AI supplier how its output is marked.",
    regulationType: "legislation",
    jurisdiction: "eu",
    urgency: "enforcement_live",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.96,
    affectedVendors: ["openai", "anthropic", "google", "meta", "mistral"],
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
    sourceName: "EUR-Lex",
  },
  {
    deduplicationHash: "eu-digital-omnibus-ai",
    title: "EU postpones high-risk AI rules to December 2027",
    summary:
      "The Digital Omnibus on AI was published on 24 July 2026 and is in force. Rules for stand-alone high-risk AI systems, such as those used in recruitment or credit scoring, now apply from 2 December 2027 instead of 2 August 2026. Rules for high-risk AI built into regulated products apply from 2 August 2028.",
    whyItMatters:
      "You have more time, but the duties remain. Use it to find out which of your AI uses count as high-risk and what your suppliers can document.",
    regulationType: "legislation",
    jurisdiction: "eu",
    urgency: "deadline_approaching",
    deadlineDate: "2027-12-02",
    deadlineLabel: "EU AI Act rules for stand-alone high-risk AI apply",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.84,
    affectedVendors: ["openai", "anthropic", "google", "mistral"],
    sourceUrl: "https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai",
    sourceName: "European Parliament",
  },
  {
    deduplicationHash: "eu-intimate-content-prohibition",
    title: "EU ban on AI for non-consensual intimate imagery and child sexual abuse material now applies",
    summary:
      "Since 2 December 2026 the EU AI Act has prohibited AI systems used to generate non-consensual intimate imagery or child sexual abuse material. The ban was added by the Digital Omnibus on AI and also covers organisations that use such systems for those purposes.",
    whyItMatters:
      "If you offer image or video generation to EU users, ask your supplier what safeguards are in place and keep the answer on file.",
    regulationType: "legislation",
    jurisdiction: "eu",
    urgency: "enforcement_live",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.88,
    affectedVendors: ["openai", "google", "meta", "stability-ai"],
    sourceUrl: "https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai",
    sourceName: "European Parliament",
  },
  {
    deduplicationHash: "colorado-ai-act-enforcement",
    title: "Colorado replaces its AI Act: new law takes effect 1 January 2027",
    summary:
      "Colorado repealed its 2024 AI Act (SB 24-205) before it took effect. The replacement, SB 26-189, covers automated decision-making technology used in consequential decisions such as employment, and takes effect on 1 January 2027. The Attorney General's rules follow on 14 January 2027. His office has said it will take no enforcement action for the first three months, and a court order in a case brought by xAI also holds back enforcement.",
    whyItMatters:
      "If you use automated decisions that affect people in Colorado, the duties start on 1 January even though enforcement is paused.",
    regulationType: "legislation",
    jurisdiction: "us_state",
    jurisdictionDetail: "Colorado",
    urgency: "deadline_approaching",
    deadlineDate: "2027-01-01",
    deadlineLabel: "Colorado SB 26-189 takes effect",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.91,
    affectedVendors: ["openai", "anthropic", "google", "microsoft"],
    sourceUrl: "https://leg.colorado.gov/bill_files/116489/download",
    sourceName: "Colorado General Assembly",
  },
  {
    deduplicationHash: "us-eo-state-preemption",
    title: "US executive order directs federal challenge to state AI laws",
    summary:
      "President Trump signed an executive order on 11 December 2025 directing the Attorney General to set up a task force to challenge state AI laws in court. It also tells agencies to consider making some grants conditional on states not enforcing certain AI laws. It names Colorado's law. The order does not itself cancel any state law.",
    whyItMatters:
      "State AI laws still apply unless a court or Congress says otherwise. If you sell into the US, keep tracking them state by state.",
    regulationType: "executive_action",
    jurisdiction: "us_federal",
    urgency: "in_effect",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.82,
    affectedVendors: ["openai", "anthropic", "google", "meta", "microsoft"],
    sourceUrl: "https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/",
    sourceName: "White House",
  },
  {
    deduplicationHash: "nist-ai-rmf-update",
    title: "NIST drafts version 2.0 of its AI risk framework; comments close 8 February 2027",
    summary:
      "On 9 December 2026 the US standards agency NIST released a draft update to its 2023 AI Risk Management Framework, renamed the Super Intelligence Risk Management Framework 2.0. It remains voluntary, and public comments are open until 8 February 2027.",
    whyItMatters:
      "If your AI policy or supplier questionnaires cite the NIST framework, expect the name and references to change once the draft is final.",
    regulationType: "standards",
    jurisdiction: "us_federal",
    urgency: "proposed_draft",
    deadlineDate: "2027-02-08",
    deadlineLabel: "Comments close on NIST's draft risk framework 2.0",
    lastVerified: new Date("2026-12-26T21:30:00Z"),
    relevance: 0.86,
    affectedVendors: ["openai", "anthropic", "google", "microsoft", "meta"],
    sourceUrl: "https://www.nist.gov/node/1914251",
    sourceName: "NIST",
  },
  {
    deduplicationHash: "uk-automated-decisions",
    title: "UK rules on automated decisions are in force, with final ICO guidance",
    summary:
      "Since 5 February 2026, UK data protection law has allowed wider use of automated decisions, with safeguards. If a decision with a legal or similarly significant effect is made without meaningful human involvement, people must be told about it and be able to comment, ask for human intervention and contest it. The data protection regulator published final guidance in December 2026 and must also write a statutory code on AI.",
    whyItMatters:
      "Check any AI that screens job applicants, sets prices for individuals or approves customers. If nobody meaningfully reviews the outcome, these safeguards are likely to apply.",
    regulationType: "legislation",
    jurisdiction: "uk",
    urgency: "in_effect",
    lastVerified: new Date("2026-12-26T21:45:00Z"),
    relevance: 0.95,
    affectedVendors: [],
    sourceUrl: "https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/12/organisations-urged-to-check-whether-they-are-making-automated-decisions/",
    sourceName: "ICO",
  },
  {
    deduplicationHash: "uk-cma-ai-agents",
    title: "UK: businesses are responsible for what their AI agents tell customers",
    summary:
      "Guidance from the Competition and Markets Authority, updated on 30 October 2026, says a business is responsible for its AI agent as it is for an employee, even if another company supplies the agent. Businesses should label agents that could be mistaken for a person and check regularly that they work properly. Breaking consumer law can lead to a fine of up to 10% of worldwide turnover.",
    whyItMatters:
      "If an AI agent answers customers or handles refunds for you, name someone to review what it says, and check the supplier's compliance before you buy.",
    regulationType: "guidance",
    jurisdiction: "uk",
    urgency: "in_effect",
    lastVerified: new Date("2026-12-26T21:45:00Z"),
    relevance: 0.93,
    affectedVendors: [],
    sourceUrl: "https://www.gov.uk/government/publications/complying-with-consumer-law-when-using-ai-agents",
    sourceName: "Competition and Markets Authority",
  },
  {
    deduplicationHash: "uk-chatbots-online-safety",
    title: "UK consults on bringing more AI chatbots under online safety law",
    summary:
      "The government proposes to extend the Online Safety Act's illegal content duties to AI chatbots that are not already covered. The consultation opened on 8 December 2026 and closes at 11:59pm on 26 January 2027. Internal business chatbots, stand-alone customer service chatbots and services mainly for business use are among the proposed exclusions. Regulations are planned for 2027.",
    whyItMatters:
      "If you offer the public a chatbot that goes beyond customer service, check whether the proposals would cover it and respond before the deadline.",
    regulationType: "legislation",
    jurisdiction: "uk",
    urgency: "proposed_draft",
    deadlineDate: "2027-01-26",
    deadlineLabel: "UK consultation on AI chatbots closes",
    lastVerified: new Date("2026-12-26T21:45:00Z"),
    relevance: 0.88,
    affectedVendors: ["openai", "anthropic", "google", "meta", "microsoft", "mistral"],
    sourceUrl: "https://www.gov.uk/government/consultations/ai-chatbots-closing-gaps-and-updating-the-online-safety-acts-illegal-content-duties",
    sourceName: "GOV.UK",
  },
  {
    deduplicationHash: "uk-copyright-ai-training",
    title: "UK copyright law is unchanged for AI training",
    summary:
      "In its report of 18 March 2026 the government said a broad copyright exception for AI training, with an opt-out for rights holders, is no longer its preferred option. It has not chosen a replacement and is gathering more evidence, so existing copyright law continues to apply.",
    whyItMatters:
      "If you train or fine-tune models on other people's content in the UK, do not count on a new exception. Ask suppliers what their models were trained on and whether they cover copyright claims.",
    regulationType: "legislation",
    jurisdiction: "uk",
    urgency: "in_effect",
    lastVerified: new Date("2026-12-26T21:45:00Z"),
    relevance: 0.85,
    affectedVendors: ["openai", "anthropic", "google", "meta", "stability-ai"],
    sourceUrl: "https://www.gov.uk/government/publications/report-and-impact-assessment-on-copyright-and-artificial-intelligence/report-on-copyright-and-artificial-intelligence",
    sourceName: "GOV.UK",
  },
];

async function main() {
  for (const item of regulations) {
    const result = await db
      .insert(regulationItemsTable)
      .values(item)
      .onConflictDoNothing()
      .returning({ id: regulationItemsTable.id, title: regulationItemsTable.title });

    if (result.length === 0) {
      console.log(`Skipped (already seeded): ${item.title}`);
    } else {
      console.log(`Inserted #${result[0].id}: ${result[0].title}`);
    }
  }
  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
