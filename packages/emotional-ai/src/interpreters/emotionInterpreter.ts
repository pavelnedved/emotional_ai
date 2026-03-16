import type {
  EmotionalInterpretation,
  InteractionAppraisal,
  PerceivedUserEmotion,
  UserEmotionalState
} from "../types/index.js";

type EmotionInterpreterInput = {
  state: UserEmotionalState;
  perception: PerceivedUserEmotion;
  appraisal: InteractionAppraisal;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function withConfidence(value: number, confidence: number): number {
  return value * clamp(confidence, 0, 1);
}

export async function interpretEmotion(input: EmotionInterpreterInput): Promise<EmotionalInterpretation> {
  const confidence = clamp((input.perception.confidence + input.appraisal.confidence) / 2, 0, 1);
  const tags = [
    `user_${input.perception.primaryEmotion.replace(/\s+/g, "_").toLowerCase()}`,
    `interaction_${input.perception.interactionType}`,
    `orientation_${input.appraisal.assistantOrientation}`,
    `relationship_${input.appraisal.relationshipSignal}`
  ];

  switch (input.appraisal.assistantOrientation) {
    case "warmth":
      return {
        acuteDelta: {
          valence: withConfidence(0.18, confidence),
          arousal: withConfidence(0.04 + input.appraisal.attentionalDemand * 0.04, confidence)
        },
        chronicDelta: {
          valence: withConfidence(0.06, confidence),
          arousal: withConfidence(0.01, confidence)
        },
        relationshipDelta: {
          trust: 0.18,
          familiarity: 0.12,
          tension: -0.08
        },
        causeTags: tags,
        confidence,
        rationale: "Appreciation reinforced warmth and trust rather than merely labeling the interaction as positive."
      };
    case "care":
      return {
        acuteDelta: {
          valence: withConfidence(0.06, confidence),
          arousal: withConfidence(0.16 + input.appraisal.attentionalDemand * 0.12, confidence)
        },
        chronicDelta: {
          valence: withConfidence(0.03, confidence),
          arousal: withConfidence(0.03, confidence)
        },
        relationshipDelta: {
          trust: 0.08,
          familiarity: 0.04,
          tension: -0.04
        },
        causeTags: tags,
        confidence,
        rationale: "Vulnerability increased care and attention without pushing the assistant into mirrored distress."
      };
    case "repair":
      return {
        acuteDelta: {
          valence: withConfidence(-0.14, confidence),
          arousal: withConfidence(0.18 + input.appraisal.attentionalDemand * 0.1, confidence)
        },
        chronicDelta: {
          valence: withConfidence(-0.04, confidence),
          arousal: withConfidence(0.04, confidence)
        },
        relationshipDelta: {
          trust: -0.12,
          tension: 0.18
        },
        causeTags: tags,
        confidence,
        rationale: "A complaint directed at the assistant should create repair pressure and relational strain."
      };
    case "caution":
    case "firmness":
      return {
        acuteDelta: {
          valence: withConfidence(-0.18, confidence),
          arousal: withConfidence(0.22 + input.appraisal.attentionalDemand * 0.08, confidence)
        },
        chronicDelta: {
          valence: withConfidence(-0.06, confidence),
          arousal: withConfidence(0.05, confidence)
        },
        relationshipDelta: {
          trust: -0.15,
          tension: 0.24
        },
        causeTags: tags,
        confidence,
        rationale: "Hostility should increase caution and tension rather than simply mirror the user's affect."
      };
    default:
      return {
        acuteDelta: {
          valence: withConfidence(0.02, confidence),
          arousal: withConfidence(0.04 + input.appraisal.attentionalDemand * 0.04, confidence)
        },
        chronicDelta: {
          valence: withConfidence(0.01, confidence),
          arousal: withConfidence(0.01, confidence)
        },
        relationshipDelta: {
          trust: input.perception.interactionType === "request" ? 0.02 : 0,
          tension: 0
        },
        causeTags: tags,
        confidence,
        rationale: "Neutral requests should lead to a mild, helpful orientation."
      };
  }
}
