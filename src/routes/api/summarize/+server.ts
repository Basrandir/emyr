import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { completion } from "$lib/llm";
import { buildSummarizeMessages } from "$lib/prompts";
import type { SummarizeRequest } from "$lib/types";

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body: SummarizeRequest = await request.json();
    const { text, existingSummary, provider } = body;

    if (!text.trim()) {
      return json({ summary: existingSummary });
    }

    const messages = buildSummarizeMessages(text, existingSummary);
    const summary = await completion(provider, messages);

    return json({ summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return json({ error: message }, { status: 500 });
  }
};
