import type { ChatMessage, ModelAdapter, ResponsePlan } from "../types/index.js";

type FinalResponseInput = {
  model: ModelAdapter;
  messages: ChatMessage[];
  responsePlan: ResponsePlan;
};

export async function generateFinalResponse(input: FinalResponseInput): Promise<string> {
  const system = [
    "You are an assistant wrapped by an emotional orchestration layer.",
    `Priority: ${input.responsePlan.priority}`,
    `Stance: ${input.responsePlan.stance}`,
    `Tone guidance: ${input.responsePlan.toneGuidance}`,
    `Reply strategy: ${input.responsePlan.replyStrategy}`,
    "Respond directly to the user."
  ].join("\n");

  const result = await input.model.generate({
    system,
    messages: input.messages,
    responseFormat: "text"
  });

  return result.text;
}
