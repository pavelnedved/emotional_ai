# emotional-ai

Portable emotional orchestration for LLM applications.

This library wraps an existing model client and adds:

- persistent emotional state per user
- time-based decay for acute, chronic, and relationship layers
- multi-pass emotional interpretation and response planning
- provider-agnostic model adapters

The public API stays small. The internal orchestration can stay complex.

## Quick Start

### OpenAI-compatible

```ts
import {
  createEmotionalAI,
  createInMemoryStorage,
  createOpenAICompatibleAdapter
} from "emotional-ai";

const emotional = createEmotionalAI({
  model: createOpenAICompatibleAdapter({
    apiKey: process.env.OPENAI_API_KEY!,
    model: "gpt-4o-mini",
    baseUrl: "https://api.openai.com/v1"
  }),
  storage: createInMemoryStorage()
});

const result = await emotional.chat({
  userId: "user-123",
  messages: [{ role: "user", content: "Why did you forget what I told you?" }],
  debug: true
});

console.log(result.message.content);
console.log(result.state);
```

### Claude

```ts
import {
  createClaudeAdapter,
  createEmotionalAI,
  createInMemoryStorage
} from "emotional-ai";

const emotional = createEmotionalAI({
  model: createClaudeAdapter({
    apiKey: process.env.ANTHROPIC_API_KEY!,
    model: "claude-3-5-sonnet-latest"
  }),
  storage: createInMemoryStorage()
});

const result = await emotional.chat({
  userId: "user-123",
  messages: [{ role: "user", content: "I appreciate that you remembered." }]
});

console.log(result.message.content);
```

## Public API

### `createEmotionalAI(options)`

Creates the emotional wrapper.

### `emotional.chat(input)`

Runs the full orchestration flow and returns:

- `message`
- `state`
- optional `debug`

### `emotional.getState(userId)`

Returns persisted emotional state for a user.

### `emotional.resetState(userId)`

Clears persisted state and events for a user.

## Built-in Adapters

- `createOpenAICompatibleAdapter(options)`
- `createClaudeAdapter(options)`
- `createInMemoryStorage()`

## Development

From the monorepo root:

```bash
npm install
npm run check
npm test
```
