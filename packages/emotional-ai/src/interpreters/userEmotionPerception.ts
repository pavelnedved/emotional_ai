import type {
  ChatMessage,
  EmotionalEvent,
  InteractionType,
  ModelAdapter,
  PerceivedEmotionTarget,
  PerceivedUserEmotion,
  UserEmotionalState
} from "../types/index.js";

type UserEmotionPerceptionInput = {
  model: ModelAdapter;
  state: UserEmotionalState;
  messages: ChatMessage[];
  events: EmotionalEvent[];
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildPerception(
  primaryEmotion: string,
  interactionType: InteractionType,
  target: PerceivedEmotionTarget,
  intensity: number,
  confidence: number,
  signals: string[],
  rationale: string
): PerceivedUserEmotion {
  return {
    primaryEmotion,
    interactionType,
    target,
    intensity: clamp(intensity, 0, 1),
    confidence: clamp(confidence, 0, 1),
    signals,
    rationale
  };
}

function fallbackPerception(message: ChatMessage): PerceivedUserEmotion {
  const lowered = message.content.toLowerCase();

  if (/(thank|thanks|appreciate|helpful|grateful|love this)/.test(lowered)) {
    return buildPerception(
      "gratitude",
      "appreciation",
      "assistant",
      0.55,
      0.45,
      ["gratitude", "positive_feedback"],
      "Fallback heuristic detected appreciation directed at the assistant."
    );
  }

  if (/(overwhelmed|exhausted|anxious|scared|sad|struggling|burned out)/.test(lowered)) {
    return buildPerception(
      "distress",
      "vulnerability",
      "self",
      0.75,
      0.45,
      ["distress", "support_signal"],
      "Fallback heuristic detected vulnerable self-disclosure."
    );
  }

  if (/(why did you|you forgot|you never|annoyed|upset with you|disappointed)/.test(lowered)) {
    return buildPerception(
      "frustration",
      "complaint",
      "assistant",
      0.72,
      0.45,
      ["frustration", "assistant_directed"],
      "Fallback heuristic detected a complaint directed at the assistant."
    );
  }

  if (/(hate you|idiot|stupid|shut up|worthless|useless)/.test(lowered)) {
    return buildPerception(
      "hostility",
      "hostility",
      "assistant",
      0.85,
      0.45,
      ["hostility", "assistant_directed"],
      "Fallback heuristic detected hostile language directed at the assistant."
    );
  }

  return buildPerception(
    "neutral",
    "request",
    "unclear",
    0.2,
    0.25,
    ["neutral_request"],
    "Fallback heuristic treated the message as a neutral request."
  );
}

function parsePerception(rawText: string): PerceivedUserEmotion | null {
  try {
    const parsed = JSON.parse(rawText) as PerceivedUserEmotion;

    if (
      !parsed ||
      typeof parsed.primaryEmotion !== "string" ||
      typeof parsed.interactionType !== "string" ||
      typeof parsed.target !== "string" ||
      typeof parsed.intensity !== "number" ||
      typeof parsed.confidence !== "number" ||
      !Array.isArray(parsed.signals)
    ) {
      return null;
    }

    return {
      ...parsed,
      intensity: clamp(parsed.intensity, 0, 1),
      confidence: clamp(parsed.confidence, 0, 1)
    };
  } catch {
    return null;
  }
}

export async function perceiveUserEmotion(
  input: UserEmotionPerceptionInput
): Promise<PerceivedUserEmotion> {
  const latestMessage = [...input.messages].reverse().find((message) => message.role === "user");

  if (!latestMessage) {
    return buildPerception(
      "none",
      "neutral",
      "unclear",
      0,
      1,
      ["no_user_message"],
      "No user message was available."
    );
  }

  const prompt = [
    "You are a user emotion perception model for an emotionally-aware assistant.",
    "Return only valid JSON.",
    'Schema: {"primaryEmotion":string,"interactionType":"complaint"|"appreciation"|"vulnerability"|"request"|"boundary_test"|"hostility"|"neutral","target":"assistant"|"self"|"external"|"unclear","intensity":number,"confidence":number,"signals":string[],"rationale":string}',
    "Describe the user's apparent emotional signal, not the assistant's emotion.",
    "Do not propose assistant state changes yet.",
    "Constraints:",
    "- intensity in [0, 1]",
    "- confidence in [0, 1]",
    "- signals should be short snake_case strings",
    `Current state: ${JSON.stringify(input.state)}`,
    `Recent events: ${JSON.stringify(input.events)}`,
    `Conversation: ${JSON.stringify(input.messages)}`
  ].join("\n");

  const result = await input.model.generate({
    system: prompt,
    messages: [{ role: "user", content: latestMessage.content }],
    responseFormat: "json"
  });

  return parsePerception(result.text) ?? fallbackPerception(latestMessage);
}
