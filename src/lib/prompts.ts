import type { LLMMessage } from "$lib/types";

const STORY_SYSTEM_PROMPT = `You are a skilled fiction writer. Your task is to continue writing a story. Follow these rules strictly:
- Write ONLY the story continuation. No meta-commentary, no explanations, no notes.
- Match the existing writing style, tone, and voice.
- Maintain consistency with established characters, settings, and plot.
- Write vivid, engaging prose with strong sensory details.
- Each paragraph should flow naturally from the previous content.
- Do not repeat information already in the story.
- Do not use markdown formatting. Write plain prose only.`;

export function buildGenerationMessages({
  storySetup,
  storySummary,
  recentStory,
  whatHappensNext,
  paragraphCount,
}: {
  storySetup: string;
  storySummary: string;
  recentStory: string;
  whatHappensNext: string;
  paragraphCount: number;
}): LLMMessage[] {
  const messages: LLMMessage[] = [{ role: "system", content: STORY_SYSTEM_PROMPT }];

  let userPrompt = "";

  if (storySetup.trim()) {
    userPrompt += `## Story Setup\n${storySetup.trim()}\n\n`;
  }

  if (storySummary.trim()) {
    userPrompt += `## Story So Far (Summary)\n${storySummary.trim()}\n\n`;
  }

  if (recentStory.trim()) {
    userPrompt += `## Recent Story Text\n${recentStory.trim()}\n\n`;
  }

  if (whatHappensNext.trim()) {
    userPrompt += `## What Should Happen Next\n${whatHappensNext.trim()}\n\n`;
  }

  userPrompt += `Continue the story by writing exactly ${paragraphCount} paragraph${paragraphCount > 1 ? "s" : ""}. Start writing immediately without any preamble.`;

  messages.push({ role: "user", content: userPrompt });

  return messages;
}

const SUMMARIZE_SYSTEM_PROMPT = `You are a precise story summarizer. Create a detailed summary that preserves:
- All character names, descriptions, and relationships
- Key plot points and events in chronological order
- World-building details (settings, rules, lore)
- Current emotional states and motivations
- Any unresolved plot threads or foreshadowing
- The current situation and where characters are

Be thorough but concise. This summary will be used to maintain story consistency when generating new content.`;

export function buildSummarizeMessages(
  text: string,
  existingSummary: string
): LLMMessage[] {
  const messages: LLMMessage[] = [
    { role: "system", content: SUMMARIZE_SYSTEM_PROMPT },
  ];

  let userPrompt = "";

  if (existingSummary.trim()) {
    userPrompt += `## Previous Summary\n${existingSummary.trim()}\n\n`;
    userPrompt += `## New Story Content to Incorporate\n${text.trim()}\n\n`;
    userPrompt += `Update the summary to incorporate the new content. Maintain all important details from the previous summary while adding the new events.`;
  } else {
    userPrompt += `## Story Content\n${text.trim()}\n\n`;
    userPrompt += `Create a comprehensive summary of this story content.`;
  }

  messages.push({ role: "user", content: userPrompt });

  return messages;
}
