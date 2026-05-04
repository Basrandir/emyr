<script lang="ts">
  import type { ProviderConfig } from "$lib/types";
  import {
    needsSummarization,
    splitStoryForSummarization,
    estimateTokens,
  } from "$lib/summarizer";

  const PARAGRAPH_OPTIONS = [1, 2, 3, 4, 5];

  let storySetup = $state("");
  let story = $state("");
  let whatHappensNext = $state("");
  let paragraphCount = $state(2);
  let storySummary = $state("");
  let isGenerating = $state(false);
  let isSummarizing = $state(false);
  let error: string | null = $state(null);
  let serverUrl = $state("http://localhost:8080");
  let showSettings = $state(false);
  let showSummary = $state(false);

  let abortController: AbortController | null = null;
  let storyTextarea: HTMLTextAreaElement;

  let wordCount = $derived(story.trim() ? story.trim().split(/\s+/).length : 0);
  let tokenEstimate = $derived(estimateTokens(story));

  function getProvider(): ProviderConfig {
    return { type: "llamacpp", baseUrl: serverUrl };
  }

  async function summarizeIfNeeded(currentStory: string) {
    if (!needsSummarization(currentStory, storySummary)) return;

    isSummarizing = true;
    try {
      const { toSummarize, recentText } =
        splitStoryForSummarization(currentStory);

      if (!toSummarize) return;

      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: toSummarize,
          existingSummary: storySummary,
          provider: getProvider(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Summarization failed");
      }

      const data = await response.json();
      storySummary = data.summary;
      story = recentText;
    } catch (err) {
      console.error("Summarization error:", err);
    } finally {
      isSummarizing = false;
    }
  }

  async function handleGenerate() {
    isGenerating = true;
    error = null;

    abortController = new AbortController();

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storySetup,
          currentStory: story,
          storySummary,
          whatHappensNext,
          paragraphCount,
          provider: getProvider(),
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || `Server error ${response.status}`);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      const separator = story.trim() ? "\n\n" : "";
      let newContent = "";

      story += separator;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        newContent += text;
        story += text;
      }

      if (storyTextarea) {
        storyTextarea.scrollTop = storyTextarea.scrollHeight;
      }

      const fullStory = story;
      summarizeIfNeeded(fullStory);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User cancelled
      } else {
        error = err instanceof Error ? err.message : "Generation failed";
      }
    } finally {
      isGenerating = false;
      abortController = null;
    }
  }

  function handleStop() {
    abortController?.abort();
  }

  function handleClear() {
    story = "";
    storySummary = "";
    error = null;
  }
</script>

<div class="flex flex-col h-full gap-4 p-4 max-w-5xl mx-auto w-full">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <h1 class="text-xl font-semibold tracking-tight">Emyr</h1>
    <div class="flex items-center gap-2">
      {#if storySummary}
        <button
          onclick={() => (showSummary = !showSummary)}
          class="text-xs px-3 py-1.5 rounded-md bg-surface border border-border text-muted hover:text-foreground hover:border-border-focus transition-colors"
        >
          {showSummary ? "Hide" : "Show"} Summary
        </button>
      {/if}
      <button
        onclick={() => (showSettings = !showSettings)}
        class="text-xs px-3 py-1.5 rounded-md bg-surface border border-border text-muted hover:text-foreground hover:border-border-focus transition-colors"
      >
        Settings
      </button>
    </div>
  </div>

  <!-- Settings panel -->
  {#if showSettings}
    <div class="p-3 rounded-lg bg-surface border border-border">
      <label class="block text-xs text-muted mb-1">
        Llama.cpp Server URL
      </label>
      <input
        type="text"
        bind:value={serverUrl}
        class="w-full px-3 py-2 rounded-md bg-background border border-border text-sm text-foreground focus:outline-none focus:border-border-focus"
        placeholder="http://localhost:8080"
      />
    </div>
  {/if}

  <!-- Summary panel -->
  {#if showSummary && storySummary}
    <div class="p-3 rounded-lg bg-surface border border-border">
      <div class="flex items-center justify-between mb-1">
        <span class="text-xs text-muted">Story Summary (auto-generated)</span>
        {#if isSummarizing}
          <span class="text-xs text-accent">Updating...</span>
        {/if}
      </div>
      <p class="text-sm text-foreground/80 whitespace-pre-wrap">
        {storySummary}
      </p>
    </div>
  {/if}

  <!-- Story Setup -->
  <div>
    <label class="block text-xs text-muted mb-1.5">
      Story Setup
      <span class="text-muted/60">
        — characters, genre, world, style, plot outline...
      </span>
    </label>
    <textarea
      bind:value={storySetup}
      rows={3}
      class="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm leading-relaxed resize-y focus:outline-none focus:border-border-focus placeholder:text-muted/50 min-h-[60px]"
      placeholder="A dark fantasy story set in a crumbling empire. The protagonist is a disgraced knight..."
    ></textarea>
  </div>

  <!-- Story Output — main area -->
  <div>
    <div class="flex items-center justify-between mb-1.5">
      <label class="text-xs text-muted">Story</label>
      <div class="flex items-center gap-3 text-xs text-muted/60">
        {#if isSummarizing}
          <span class="text-accent">Summarizing context...</span>
        {/if}
        <span>{wordCount.toLocaleString()} words</span>
        <span>~{tokenEstimate.toLocaleString()} tokens</span>
        {#if story}
          <button
            onclick={handleClear}
            class="text-muted hover:text-error transition-colors"
          >
            Clear
          </button>
        {/if}
      </div>
    </div>
    <textarea
      bind:this={storyTextarea}
      bind:value={story}
      class="w-full px-4 py-3 rounded-lg bg-surface border border-border text-sm leading-relaxed resize-y focus:outline-none focus:border-border-focus placeholder:text-muted/50 min-h-[300px]"
      placeholder="Your story will appear here. You can also start writing directly..."
    ></textarea>
  </div>

  <!-- What Happens Next -->
  <div>
    <label class="block text-xs text-muted mb-1.5">
      What Happens Next
      <span class="text-muted/60">— guide the next generation</span>
    </label>
    <textarea
      bind:value={whatHappensNext}
      rows={2}
      class="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm leading-relaxed resize-y focus:outline-none focus:border-border-focus placeholder:text-muted/50 min-h-[48px]"
      placeholder="The knight enters the abandoned cathedral and discovers a hidden passage..."
    ></textarea>
  </div>

  <!-- Error display -->
  {#if error}
    <div class="px-3 py-2 rounded-lg bg-error/10 border border-error/20 text-error text-sm">
      {error}
    </div>
  {/if}

  <!-- Controls -->
  <div class="flex items-center gap-3 pb-2">
    {#if isGenerating}
      <button
        onclick={handleStop}
        class="px-5 py-2.5 rounded-lg bg-surface border border-border text-sm font-medium hover:bg-surface-hover transition-colors"
      >
        Stop
      </button>
    {:else}
      <button
        onclick={handleGenerate}
        class="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors disabled:opacity-40"
        disabled={isGenerating}
      >
        Continue Story
      </button>
    {/if}

    <div class="flex items-center gap-2">
      <label class="text-xs text-muted">Paragraphs:</label>
      <select
        bind:value={paragraphCount}
        class="px-2 py-2 rounded-md bg-surface border border-border text-sm text-foreground focus:outline-none focus:border-border-focus"
      >
        {#each PARAGRAPH_OPTIONS as n}
          <option value={n}>{n}</option>
        {/each}
      </select>
    </div>

    {#if isGenerating}
      <div class="flex items-center gap-1 ml-2">
        <span class="typing-dot w-1.5 h-1.5 rounded-full bg-accent"></span>
        <span class="typing-dot w-1.5 h-1.5 rounded-full bg-accent"></span>
        <span class="typing-dot w-1.5 h-1.5 rounded-full bg-accent"></span>
      </div>
    {/if}
  </div>
</div>
