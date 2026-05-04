// Rough token estimation: ~4 chars per token for English prose.
// We keep the recent text verbatim and summarize everything before it.
const CHARS_PER_TOKEN = 4;

// When total story exceeds this many estimated tokens, trigger summarization.
const SUMMARIZE_THRESHOLD_TOKENS = 3000;

// Keep this many characters of recent story verbatim (not summarized).
const RECENT_CHARS_TO_KEEP = 4000;

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function needsSummarization(currentStory: string, existingSummary: string): boolean {
  const storyTokens = estimateTokens(currentStory);
  const summaryTokens = estimateTokens(existingSummary);
  return storyTokens + summaryTokens > SUMMARIZE_THRESHOLD_TOKENS;
}

/**
 * Split the story into text-to-summarize and recent text to keep verbatim.
 * Splits at paragraph boundaries to avoid cutting mid-paragraph.
 */
export function splitStoryForSummarization(story: string): {
  toSummarize: string;
  recentText: string;
} {
  if (story.length <= RECENT_CHARS_TO_KEEP) {
    return { toSummarize: "", recentText: story };
  }

  const splitPoint = story.length - RECENT_CHARS_TO_KEEP;

  // Find nearest paragraph break after the split point
  const nextBreak = story.indexOf("\n\n", splitPoint);
  const actualSplit = nextBreak !== -1 ? nextBreak : splitPoint;

  return {
    toSummarize: story.slice(0, actualSplit).trim(),
    recentText: story.slice(actualSplit).trim(),
  };
}

/**
 * Given the full story and an existing summary, determine what recent text
 * to send to the LLM for generation context.
 */
export function getRecentStoryForContext(
  story: string,
  maxChars: number = RECENT_CHARS_TO_KEEP
): string {
  if (story.length <= maxChars) {
    return story;
  }

  const start = story.length - maxChars;
  const nextBreak = story.indexOf("\n\n", start);
  const actualStart = nextBreak !== -1 && nextBreak < start + 500 ? nextBreak : start;

  return story.slice(actualStart).trim();
}
