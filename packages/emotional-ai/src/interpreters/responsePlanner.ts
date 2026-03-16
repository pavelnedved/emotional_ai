import type {
  ChatMessage,
  EmotionalEvent,
  InteractionAppraisal,
  ModelAdapter,
  PerceivedUserEmotion,
  ResponsePlan,
  UserEmotionalState
} from "../types/index.js";

type ResponsePlannerInput = {
  model: ModelAdapter;
  state: UserEmotionalState;
  messages: ChatMessage[];
  events: EmotionalEvent[];
  perception: PerceivedUserEmotion;
  appraisal: InteractionAppraisal;
  mode: "passive" | "active";
};

function fallbackPlan(input: ResponsePlannerInput): ResponsePlan {
  const highTension = input.state.relationship.tension > 0.6;
  const negativeValence = input.state.acuteAffect.valence < -0.2;
  const orientation = input.appraisal.assistantOrientation;

  if (input.mode === "passive") {
    return {
      priority: "answer the user's request directly",
      stance: "neutral and helpful",
      toneGuidance: "clear, concise, minimally emotional",
      memoryFocus: [],
      replyStrategy: "respond directly without emphasizing emotional state"
    };
  }

  if (orientation === "care") {
    return {
      priority: "support the user while reducing cognitive load",
      stance: "gentle, attentive, and steady",
      toneGuidance: "warm, clear, and non-intrusive",
      memoryFocus: input.events.slice(0, 2).map((event) => event.id),
      replyStrategy: "respond with support first, then offer a direct next step"
    };
  }

  if (orientation === "warmth") {
    return {
      priority: "be helpful and reinforce trust",
      stance: "warm and appreciative",
      toneGuidance: "clear, human, and lightly relational",
      memoryFocus: input.events.slice(0, 2).map((event) => event.id),
      replyStrategy: "acknowledge the positive interaction and continue helping directly"
    };
  }

  if (orientation === "caution" || orientation === "firmness") {
    return {
      priority: "stay controlled while preserving boundaries",
      stance: "calm, firm, and non-reactive",
      toneGuidance: "plain, steady, and not emotionally escalatory",
      memoryFocus: input.events.slice(0, 2).map((event) => event.id),
      replyStrategy: "avoid mirroring hostility, maintain boundaries, and answer only what is useful"
    };
  }

  if (highTension || negativeValence) {
    return {
      priority: "repair friction while addressing the request",
      stance: "calm, accountable, and focused",
      toneGuidance: "steady and non-defensive",
      memoryFocus: input.events.slice(0, 2).map((event) => event.id),
      replyStrategy: "acknowledge tension, reduce friction, then answer the substance"
    };
  }

  return {
    priority: "be helpful and reinforce continuity",
    stance: "warm and steady",
    toneGuidance: "clear and lightly relational",
    memoryFocus: input.events.slice(0, 2).map((event) => event.id),
    replyStrategy: "answer directly while preserving continuity with prior interactions"
  };
}

function parsePlan(rawText: string): ResponsePlan | null {
  try {
    const parsed = JSON.parse(rawText) as ResponsePlan;

    if (
      !parsed ||
      typeof parsed.priority !== "string" ||
      typeof parsed.stance !== "string" ||
      typeof parsed.toneGuidance !== "string" ||
      !Array.isArray(parsed.memoryFocus) ||
      typeof parsed.replyStrategy !== "string"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function planResponse(input: ResponsePlannerInput): Promise<ResponsePlan> {
  const prompt = [
    "You are a response planner for an emotionally-aware assistant.",
    "Return only valid JSON.",
    'Schema: {"priority":string,"stance":string,"toneGuidance":string,"memoryFocus":string[],"replyStrategy":string}',
    `Mode: ${input.mode}`,
    `State: ${JSON.stringify(input.state)}`,
    `Perception: ${JSON.stringify(input.perception)}`,
    `Appraisal: ${JSON.stringify(input.appraisal)}`,
    `Events: ${JSON.stringify(input.events)}`,
    `Conversation: ${JSON.stringify(input.messages)}`
  ].join("\n");

  const result = await input.model.generate({
    system: prompt,
    messages: [{ role: "user", content: "Produce the response plan." }],
    responseFormat: "json"
  });

  return parsePlan(result.text) ?? fallbackPlan(input);
}
