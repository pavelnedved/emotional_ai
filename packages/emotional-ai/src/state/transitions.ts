import type {
  EmotionalInterpretation,
  RelationshipTraits,
  UserEmotionalState
} from "../types/index.js";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampAffectValue(value: number): number {
  return clamp(value, -1, 1);
}

function clampArousal(value: number): number {
  return clamp(value, 0, 1);
}

function clampTrait(value: number): number {
  return clamp(value, 0, 1);
}

function nextRelationshipValue(
  current: RelationshipTraits,
  interpretation: EmotionalInterpretation
): RelationshipTraits {
  const delta = interpretation.relationshipDelta ?? {};
  const confidenceScale = clamp(interpretation.confidence, 0, 1);

  return {
    ...current,
    trust: clampTrait(current.trust + (delta.trust ?? 0) * 0.5 * confidenceScale),
    familiarity: clampTrait(current.familiarity + (delta.familiarity ?? 0) * 0.35 * confidenceScale),
    tension: clampTrait(current.tension + (delta.tension ?? 0) * 0.5 * confidenceScale)
  };
}

export function applyInterpretation(
  state: UserEmotionalState,
  interpretation: EmotionalInterpretation,
  now: Date
): UserEmotionalState {
  const timestamp = now.toISOString();

  const acuteValence = clampAffectValue(state.acuteAffect.valence + interpretation.acuteDelta.valence);
  const acuteArousal = clampArousal(state.acuteAffect.arousal + interpretation.acuteDelta.arousal);

  const chronicValenceDelta =
    interpretation.chronicDelta?.valence ?? interpretation.acuteDelta.valence * interpretation.confidence * 0.15;
  const chronicArousalDelta =
    interpretation.chronicDelta?.arousal ?? interpretation.acuteDelta.arousal * interpretation.confidence * 0.15;

  const chronicValence = clampAffectValue(state.chronicAffect.valence + chronicValenceDelta);
  const chronicArousal = clampArousal(state.chronicAffect.arousal + chronicArousalDelta);

  const relationship = nextRelationshipValue(state.relationship, interpretation);

  return {
    ...state,
    acuteAffect: {
      valence: acuteValence,
      arousal: acuteArousal,
      updatedAt: timestamp
    },
    chronicAffect: {
      valence: chronicValence,
      arousal: chronicArousal,
      updatedAt: timestamp
    },
    relationship: {
      ...relationship,
      updatedAt: timestamp
    },
    causeTags: interpretation.causeTags,
    lastInteractionAt: timestamp
  };
}
