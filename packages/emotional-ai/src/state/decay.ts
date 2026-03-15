import type { Affect2D, RelationshipTraits, UserEmotionalState } from "../types/index.js";

const HOUR_MS = 60 * 60 * 1000;

function decayTowardZero(value: number, hoursElapsed: number, halfLifeHours: number): number {
  const factor = Math.pow(0.5, hoursElapsed / halfLifeHours);
  return value * factor;
}

function decayTowardBaseline(value: number, baseline: number, hoursElapsed: number, halfLifeHours: number): number {
  const factor = Math.pow(0.5, hoursElapsed / halfLifeHours);
  return baseline + (value - baseline) * factor;
}

function updateAffectTimestamp(affect: Affect2D, timestamp: string): Affect2D {
  return {
    ...affect,
    updatedAt: timestamp
  };
}

function updateRelationshipTimestamp(relationship: RelationshipTraits, timestamp: string): RelationshipTraits {
  return {
    ...relationship,
    updatedAt: timestamp
  };
}

export function applyDecay(state: UserEmotionalState, now: Date): UserEmotionalState {
  const nowIso = now.toISOString();
  const hoursElapsed = Math.max(0, now.getTime() - new Date(state.lastInteractionAt).getTime()) / HOUR_MS;

  const acute = updateAffectTimestamp(
    {
      ...state.acuteAffect,
      valence: decayTowardZero(state.acuteAffect.valence, hoursElapsed, 6),
      arousal: decayTowardZero(state.acuteAffect.arousal, hoursElapsed, 3)
    },
    nowIso
  );

  const chronic = updateAffectTimestamp(
    {
      ...state.chronicAffect,
      valence: decayTowardZero(state.chronicAffect.valence, hoursElapsed, 72),
      arousal: decayTowardZero(state.chronicAffect.arousal, hoursElapsed, 48)
    },
    nowIso
  );

  const relationship = updateRelationshipTimestamp(
    {
      ...state.relationship,
      trust: decayTowardBaseline(state.relationship.trust, 0.5, hoursElapsed, 24 * 30),
      familiarity: decayTowardBaseline(state.relationship.familiarity, 0, hoursElapsed, 24 * 90),
      tension: decayTowardZero(state.relationship.tension, hoursElapsed, 24 * 14)
    },
    nowIso
  );

  return {
    ...state,
    acuteAffect: acute,
    chronicAffect: chronic,
    relationship,
    lastInteractionAt: nowIso
  };
}
