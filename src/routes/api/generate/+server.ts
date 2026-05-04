import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { streamCompletion } from "$lib/llm";
import { buildGenerationMessages } from "$lib/prompts";
import { getRecentStoryForContext } from "$lib/summarizer";
import type { GenerateRequest } from "$lib/types";

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body: GenerateRequest = await request.json();
    const {
      storySetup,
      currentStory,
      storySummary,
      whatHappensNext,
      paragraphCount,
      provider,
    } = body;

    const recentStory = getRecentStoryForContext(currentStory);

    const messages = buildGenerationMessages({
      storySetup,
      storySummary,
      recentStory,
      whatHappensNext,
      paragraphCount,
    });

    const llmStream = await streamCompletion(provider, messages);

    const encoder = new TextEncoder();
    const responseStream = new ReadableStream({
      async start(controller) {
        const reader = llmStream.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(encoder.encode(value));
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return json({ error: message }, { status: 500 });
  }
};
