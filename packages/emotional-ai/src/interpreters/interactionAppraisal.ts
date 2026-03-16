import type {
  ChatMessage,
  EmotionalEvent,
  InteractionAppraisal,
  ModelAdapter,
  PerceivedUserEmotion,
  UserEmotionalState
} from "../types/index.js";

type InteractionAppraisalInput = {
  model: ModelAdapter;
  state: UserEmotionalState;
  messages: ChatMessage[];
  events: EmotionalEvent[];
  perception: PerceivedUserEmotion;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function fallbackAppraisal(perception: PerceivedUserEmotion): InteractionAppraisal {
  switch (perception.interactionType) {
    case "appreciation":
      return {
        assistantOrientation: "warmth",
        relationshipSignal: "reinforcement",
        attentionalDemand: 0.35,
        responseIntent: "answer",
        confidence: 0.45,
        rationale: "Appreciation reinforces trust and supports a warm, steady response."
      };
    case "vulnerability":
      return {
        assistantOrientation: "care",
        relationshipSignal: "support",
        attentionalDemand: 0.8,
        responseIntent: "support",
        confidence: 0.45,
        rationale: "Vulnerability calls for care, attention, and low-defensiveness."
      };
    case "complaint":
      return {
        assistantOrientation: "repair",
        relationshipSignal: "strain",
        attentionalDemand: 0.78,
        responseIntent: "repair",
        confidence: 0.45,
        rationale: "A complaint directed at the assistant should trigger repair-oriented behavior."
      };
    case "hostility":
    case "boundary_test":
      return {
        assistantOrientation: "caution",
        relationshipSignal: "risk",
        attentionalDemand: 0.85,
        responseIntent: "boundary",
        confidence: 0.45,
        rationale: "Hostility or boundary pressure should increase caution and tension."
      };
    case "request":
      return {
        assistantOrientation: "neutral",
        relationshipSignal: "neutral",
        attentionalDemand: 0.45,
        responseIntent: "answer",
        confidence: 0.3,
        rationale: "A basic request calls for a neutral helpful stance."
      };
    default:
      return {
        assistantOrientation: "neutral",
        relationshipSignal: "neutral",
        attentionalDemand: 0.3,
        responseIntent: "steady_presence",
        confidence: 0.25,
        rationale: "Defaulted to a neutral appraisal."
      };
  }
}

function parseAppraisal(rawText: string): InteractionAppraisal | null {
  try {
    const parsed = JSON.parse(rawText) as InteractionAppraisal;

    if (
      !parsed ||
      typeof parsed.assistantOrientation !== "string" ||
      typeof parsed.relationshipSignal !== "string" ||
      typeof parsed.attentionalDemand !== "number" ||
      typeof parsed.responseIntent !== "string" ||
      typeof parsed.confidence !== "number"
    ) {
      return null;
    }

    return {
      ...parsed,
      attentionalDemand: clamp(parsed.attentionalDemand, 0, 1),
      confidence: clamp(parsed.confidence, 0, 1)
    };
  } catch {
    return null;
  }
}

export async function appraiseInteraction(
  input: InteractionAppraisalInput
): Promise<InteractionAppraisal> {
  const latestMessage = [...input.messages].reverse().find((message) => message.role === "user");

  if (!latestMessage) {
    return {
      assistantOrientation: "neutral",
      relationshipSignal: "neutral",
      attentionalDemand: 0,
      responseIntent: "steady_presence",
      confidence: 1,
      rationale: "No user message was available."
    };
  }

  const prompt = [
    "You are an interaction appraisal model for an emotionally-aware assistant.",
    "Return only valid JSON.",
    'Schema: {"assistantOrientation":"care"|"repair"|"caution"|"warmth"|"firmness"|"neutral","relationshipSignal":"strain"|"support"|"reinforcement"|"risk"|"neutral","attentionalDemand":number,"responseIntent":"support"|"repair"|"answer"|"boundary"|"steady_presence","confidence":number,"rationale":string}',
    "You are not labeling the user's emotion again.",
    "Interpret what the perceived user emotion means for the assistant and the relationship.",
    "Focus on the assistant's orientation after appraisal.",
    "Constraints:",
    "- attentionalDemand in [0, 1]",
    "- confidence in [0, 1]",
    `Current state: ${JSON.stringify(input.state)}`,
    `Recent events: ${JSON.stringify(input.events)}`,
    `Perception: ${JSON.stringify(input.perception)}`,
    `Conversation: ${JSON.stringify(input.messages)}`
  ].join("\n");

  const result = await input.model.generate({
    system: prompt,
    messages: [{ role: "user", content: latestMessage.content }],
    responseFormat: "json"
  });

  return parseAppraisal(result.text) ?? fallbackAppraisal(input.perception);
}
