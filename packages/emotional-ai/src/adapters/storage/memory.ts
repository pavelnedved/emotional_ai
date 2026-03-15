import type { EmotionalEvent, StorageAdapter, UserEmotionalState } from "../../types/index.js";

export function createInMemoryStorage(): StorageAdapter {
  const states = new Map<string, UserEmotionalState>();
  const events = new Map<string, EmotionalEvent[]>();

  return {
    async getState(userId) {
      return states.get(userId) ?? null;
    },
    async saveState(userId, state) {
      states.set(userId, state);
    },
    async resetState(userId) {
      states.delete(userId);
      events.delete(userId);
    },
    async appendEvent(userId, event) {
      const existing = events.get(userId) ?? [];
      existing.unshift(event);
      events.set(userId, existing.slice(0, 100));
    },
    async getRelevantEvents(userId, limit) {
      return (events.get(userId) ?? []).slice(0, limit);
    }
  };
}
