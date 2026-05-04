# Emyr

A story writing app powered by a local LLM. You write the setup and direction, and the AI continues the narrative using llama.cpp's OpenAI-compatible API.

Built with SvelteKit, Svelte 5, and Tailwind CSS.

## Setup

- Node.js 25+
- pnpm
- A running [llama.cpp](https://github.com/ggerganov/llama.cpp) server with a model loaded (default: `http://localhost:8080`)

```
pnpm install
pnpm dev
```
