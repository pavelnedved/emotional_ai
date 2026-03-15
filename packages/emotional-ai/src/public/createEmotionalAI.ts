import { runChat } from "../core/orchestrator.js";
import type { CreateEmotionalAIOptions, EmotionalAI } from "../types/index.js";

export function createEmotionalAI(options: CreateEmotionalAIOptions): EmotionalAI {
  return {
    async chat(input) {
      return runChat(options, input);
    },
    async getState(userId) {
      return options.storage.getState(userId);
    },
    async resetState(userId) {
      await options.storage.resetState(userId);
    }
  };
}
