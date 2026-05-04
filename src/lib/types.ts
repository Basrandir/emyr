export interface GenerateRequest {
  storySetup: string;
  currentStory: string;
  storySummary: string;
  whatHappensNext: string;
  paragraphCount: number;
  provider: ProviderConfig;
}

export interface SummarizeRequest {
  text: string;
  existingSummary: string;
  provider: ProviderConfig;
}

export interface ProviderConfig {
  type: "llamacpp";
  baseUrl: string;
  model?: string;
}

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
