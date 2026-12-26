import { db, regulationItemsTable, type InsertRegulationItem } from "@workspace/db";

// The six items previously hardcoded in
// artifacts/aiwatch/src/data/regulations.ts. Their original static `id`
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
    urgency: "enforcement_live",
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
