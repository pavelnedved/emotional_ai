import type {
  ChatMessage,
  EmotionalInterpretation,
  EmotionalEvent,
  ModelAdapter,
  UserEmotionalState
} from "../types/index.js";

type EmotionInterpreterInput = {
  model: ModelAdapter;
  state: UserEmotionalState;
  messages: ChatMessage[];
  events: EmotionalEvent[];
};

function fallbackInterpretation(message: ChatMessage): EmotionalInterpretation {
  const lowered = message.content.toLowerCase();
  const negative = ["angry", "forget", "upset", "annoyed", "hate", "bad"];
  const positive = ["thanks", "love", "great", "helpful", "good", "appreciate"];

  const negativeMatch = negative.some((word) => lowered.includes(word));
  const positiveMatch = positive.some((word) => lowered.includes(word));

  if (negativeMatch) {
    return {
      acuteDelta: { valence: -0.2, arousal: 0.2 },
      relationshipDelta: { tension: 0.1, trust: -0.05 },
      causeTags: ["negative_interaction"],
      confidence: 0.35,
      rationale: "Fallback heuristic detected negative affect words."
    };
  }

  if (positiveMatch) {
    return {
      acuteDelta: { valence: 0.15, arousal: 0.05 },
      relationshipDelta: { trust: 0.05, familiarity: 0.05 },
      causeTags: ["positive_interaction"],
      confidence: 0.35,
      rationale: "Fallback heuristic detected positive affect words."
    };
  }

  return {
    acuteDelta: { valence: 0, arousal: 0.05 },
    causeTags: ["neutral_interaction"],
    confidence: 0.2,
    rationale: "Fallback heuristic used neutral default."
  };
}

function parseInterpretation(rawText: string): EmotionalInterpretation | null {
  try {
    const parsed = JSON.parse(rawText) as EmotionalInterpretation;

    if (!parsed || !parsed.acuteDelta || !Array.isArray(parsed.causeTags) || typeof parsed.confidence !== "number") {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function interpretEmotion(input: EmotionInterpreterInput): Promise<EmotionalInterpretation> {
  const latestMessage = [...input.messages].reverse().find((message) => message.role === "user");

  if (!latestMessage) {
    return {
      acuteDelta: { valence: 0, arousal: 0 },
      causeTags: ["no_user_message"],
      confidence: 1
    };
  }

  const prompt = [
    "You are an emotional state interpreter.",
    "Return only valid JSON.",
    "Infer how the latest user message should change the assistant's emotional state toward this user.",
    'Schema: {"acuteDelta":{"valence":number,"arousal":number},"chronicDelta":{"valence":number,"arousal":number},"relationshipDelta":{"trust":number,"familiarity":number,"tension":number},"causeTags":string[],"confidence":number,"rationale":string}',
    "Constraints:",
    "- valence delta in [-1, 1]",
    "- arousal delta in [-1, 1] before later clamping",
    "- trust/familiarity/tension deltas in [-1, 1]",
    "- causeTags should be short snake_case strings",
    `Current state: ${JSON.stringify(input.state)}`,
    `Recent events: ${JSON.stringify(input.events)}`,
    `Conversation: ${JSON.stringify(input.messages)}`
  ].join("\n");

  const result = await input.model.generate({
    system: prompt,
    messages: [{ role: "user", content: latestMessage.content }],
    responseFormat: "json"
  });

  return parseInterpretation(result.text) ?? fallbackInterpretation(latestMessage);
}
