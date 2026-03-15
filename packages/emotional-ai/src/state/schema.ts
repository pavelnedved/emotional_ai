import type { UserEmotionalState } from "../types/index.js";

export function createInitialState(userId: string, now: Date): UserEmotionalState {
  const timestamp = now.toISOString();

  return {
    userId,
    acuteAffect: {
      valence: 0,
      arousal: 0,
      updatedAt: timestamp
    },
    chronicAffect: {
      valence: 0,
      arousal: 0,
      updatedAt: timestamp
    },
    relationship: {
      trust: 0.5,
      familiarity: 0,
      tension: 0,
      updatedAt: timestamp
    },
    causeTags: [],
    lastInteractionAt: timestamp
  };
}
