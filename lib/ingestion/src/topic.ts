// General outlets publish far more than AI news, so their stories are kept only
// if they mention AI. Terms match whole words: matching letters anywhere lets
// "raising" and "said" count as "ai". Leave out words with everyday meanings,
// such as "model" or "transformer", unless they sit in a specific phrase.
const AI_TERMS = [
  "a\\.?i\\.?", "agi", "artificial intelligence", "superintelligence", "machine learning", "deep learning",
  "neural net(?:work)?s?", "generative", "genai", "agentic", "vibe[- ]cod\\w*", "deepfakes?", "chatbots?",
  "llms?", "language models?", "(?:foundation|frontier|reasoning|open[- ]weights?) models?",
  "openai", "chatgpt", "gpt(?:-?\\d[\\w.]*)?", "sam altman", "anthropic", "claude", "deepmind", "gemini", "xai", "spacex ?ai", "spacexsi", "spacex super intelligence", "grok",
  "llama", "mistral", "deepseek", "copilot", "perplexity", "midjourney", "hugging ?face", "nvidia", "jensen huang",
];
const AI_PATTERN = new RegExp(`(?<![\\p{L}\\p{N}])(?:${AI_TERMS.join("|")})(?![\\p{L}\\p{N}])`, "iu");

export function mentionsAI(title: string, content: string): boolean {
  return AI_PATTERN.test(`${title} ${content}`);
}

/** Tech blogs and newsletters are chosen because they cover AI, so all their items are kept. */
export function isOnTopic(sourceType: string, title: string, content: string): boolean {
  return sourceType !== "major-outlet" || mentionsAI(title, content);
}

// Vendors whose only feed covers the whole company. The AWS feed announces every
// service, so a post is kept only if its title names an AI product, model or term.
// Titles only: summaries mention AI in passing. "Agent" alone is left out because
// AWS also uses it for monitoring software and call centre staff.
const VENDOR_TITLE_TERMS: Record<string, string[]> = {
  "aws-bedrock": [
    "bedrock", "agentcore", "sagemaker", "amazon nova", "amazon q", "kiro", "strands", "trainium", "inferentia",
    "claude", "anthropic", "openai", "gpt", "llama", "mistral", "deepseek", "qwen", "gemma", "cohere", "nemotron",
    "ai", "genai", "generative", "agentic", "llms?", "mcp", "machine learning", "foundation models?",
  ],
};
const VENDOR_TITLE_EXCLUDED: Record<string, RegExp> = {
  "aws-bedrock": /^amazon connect/i, // contact centre software
};

/** Whether a vendor's own post is about AI. Vendors not listed above keep everything. */
export function isVendorPostOnTopic(vendorSlug: string, title: string): boolean {
  const terms = VENDOR_TITLE_TERMS[vendorSlug];
  if (!terms) return true;
  if (VENDOR_TITLE_EXCLUDED[vendorSlug]?.test(title)) return false;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.join("|")})(?![\\p{L}\\p{N}])`, "iu").test(title);
}
