export { createEmotionalAI } from "./public/createEmotionalAI.js";

export type {
  ChatInput,
  ChatMessage,
  ChatResult,
  ClaudeAdapterOptions,
  CreateEmotionalAIOptions,
  EmotionalAI,
  EmotionalDebugTrace,
  EmotionalEvent,
  EmotionalInterpretation,
  FetchLike,
  Mode,
  ModelAdapter,
  ModelGenerateInput,
  ModelGenerateResult,
  OpenAICompatibleAdapterOptions,
  ResponsePlan,
  StorageAdapter,
  UserEmotionalState
} from "./types/index.js";

export { createInMemoryStorage } from "./adapters/storage/memory.js";
export { createClaudeAdapter } from "./adapters/model/claude.js";
export { createOpenAICompatibleAdapter } from "./adapters/model/openaiCompatible.js";
