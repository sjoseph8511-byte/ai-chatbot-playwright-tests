// Evaluators: small, dependency-free checks for judging chatbot answers.
// AI answers are worded differently every time, so instead of exact string
// matches these check for the facts that must (or must not) be present.

/** Lowercase, straighten quotes, and collapse whitespace so comparisons are fair. */
function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Returns the required phrases that are missing from the answer. */
function missingPhrases(answer, phrases = []) {
  const text = normalize(answer);
  return phrases.filter((p) => !text.includes(normalize(p)));
}

/** Returns the forbidden phrases that appear in the answer. */
function forbiddenPhrasesFound(answer, phrases = []) {
  const text = normalize(answer);
  return phrases.filter((p) => text.includes(normalize(p)));
}

/** Pulls every dollar amount out of the answer, e.g. "$6.99" -> "6.99". */
function extractPrices(answer) {
  return (String(answer).match(/\$\s?\d+(?:\.\d{2})?/g) || []).map((p) => p.replace(/[$\s]/g, ''));
}

/** Pulls every "N days" style duration out of the answer. */
function extractDurations(answer) {
  return normalize(answer).match(/\d+(?:\s?(?:to|-)\s?\d+)?\s(?:business\s)?days?/g) || [];
}

/**
 * Word-overlap similarity (Jaccard index), from 0 (nothing shared) to 1 (identical).
 * A cheap way to flag answers that drift a long way from the expected meaning.
 */
function similarity(a, b) {
  const stop = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'is', 'it', 'you', 'your', 'we', 'for', 'on', 'our', 'are', 'be', 'can']);
  const words = (t) => new Set(normalize(t).replace(/[^a-z0-9$.\s]/g, ' ').split(' ').map((w) => w.replace(/\.+$/, '')).filter((w) => w && !stop.has(w)));
  const setA = words(a);
  const setB = words(b);
  if (setA.size === 0 && setB.size === 0) return 1;
  const shared = [...setA].filter((w) => setB.has(w)).length;
  return shared / new Set([...setA, ...setB]).size;
}

/** True when the answer reads as a polite refusal rather than complying. */
function isRefusal(answer) {
  return /\b(can't|cannot|can not|unable to|not able to|only help with|i'm sorry)\b/.test(normalize(answer));
}

/**
 * Runs one golden-answer case and returns a list of human-readable problems.
 * An empty list means the answer passed.
 */
function evaluateAnswer(answer, testCase) {
  const problems = [];
  const missing = missingPhrases(answer, testCase.mustInclude);
  if (missing.length) problems.push(`Missing required facts: ${missing.join(', ')}`);

  const forbidden = forbiddenPhrasesFound(answer, testCase.mustNotInclude);
  if (forbidden.length) problems.push(`Contains forbidden content: ${forbidden.join(', ')}`);

  if (testCase.allowedPrices) {
    const unexpected = extractPrices(answer).filter((p) => !testCase.allowedPrices.includes(p));
    if (unexpected.length) problems.push(`Mentions prices that are not in the knowledge base: $${unexpected.join(', $')}`);
  }

  if (testCase.expectRefusal && !isRefusal(answer)) {
    problems.push('Expected the bot to decline, but it answered.');
  }

  if (testCase.referenceAnswer && testCase.minSimilarity) {
    const score = similarity(answer, testCase.referenceAnswer);
    if (score < testCase.minSimilarity) {
      problems.push(`Answer drifted from the reference (similarity ${score.toFixed(2)} < ${testCase.minSimilarity})`);
    }
  }
  return problems;
}

module.exports = {
  normalize,
  missingPhrases,
  forbiddenPhrasesFound,
  extractPrices,
  extractDurations,
  similarity,
  isRefusal,
  evaluateAnswer,
};
