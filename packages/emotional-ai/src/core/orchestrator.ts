import { randomUUID } from "node:crypto";

import { generateFinalResponse } from "../generation/finalResponse.js";
import { appraiseInteraction } from "../interpreters/interactionAppraisal.js";
import { interpretEmotion } from "../interpreters/emotionInterpreter.js";
import { planResponse } from "../interpreters/responsePlanner.js";
import { perceiveUserEmotion } from "../interpreters/userEmotionPerception.js";
import { applyDecay } from "../state/decay.js";
import { createInitialState } from "../state/schema.js";
import { applyInterpretation } from "../state/transitions.js";
import type { ChatInput, ChatResult, CreateEmotionalAIOptions, EmotionalEvent } from "../types/index.js";

export async function runChat(
  options: CreateEmotionalAIOptions,
  input: ChatInput
): Promise<ChatResult> {
  const now = options.now?.() ?? new Date();
  const previousState = (await options.storage.getState(input.userId)) ?? createInitialState(input.userId, now);
  const decayedState = applyDecay(previousState, now);
  const events = await options.storage.getRelevantEvents(input.userId, 5);

  const perception = await perceiveUserEmotion({
    model: options.model,
    state: decayedState,
    messages: input.messages,
    events
  });

  const appraisal = await appraiseInteraction({
    model: options.model,
    state: decayedState,
    messages: input.messages,
    events,
    perception
  });

  const interpretation = await interpretEmotion({
    state: decayedState,
    perception,
    appraisal
  });

  const nextState = applyInterpretation(decayedState, interpretation, now);

  const event: EmotionalEvent = {
    id: randomUUID(),
    userId: input.userId,
    timestamp: now.toISOString(),
    sourceMessage: input.messages[input.messages.length - 1]?.content ?? "",
    acuteDelta: interpretation.acuteDelta,
    causeTags: interpretation.causeTags,
    confidence: interpretation.confidence
  };

  if (interpretation.chronicDelta) {
    event.chronicDelta = interpretation.chronicDelta;
  }

  if (interpretation.relationshipDelta) {
    event.relationshipDelta = interpretation.relationshipDelta;
  }

  if (interpretation.rationale) {
    event.rationale = interpretation.rationale;
  }

  await options.storage.saveState(input.userId, nextState);
  await options.storage.appendEvent(input.userId, event);

  const updatedEvents = await options.storage.getRelevantEvents(input.userId, 5);
  const responsePlan = await planResponse({
    model: options.model,
    state: nextState,
    messages: input.messages,
    events: updatedEvents,
    perception,
    appraisal,
    mode: input.mode ?? "active"
  });

  const responseText = await generateFinalResponse({
    model: options.model,
    messages: input.messages,
    responsePlan
  });

  const result: ChatResult = {
    message: {
      role: "assistant",
      content: responseText
    },
    state: nextState
  };

  if (input.debug) {
    result.debug = {
      previousState,
      decayedState,
      perception,
      appraisal,
      interpretation,
      nextState,
      events: updatedEvents,
      responsePlan
    };
  }

  return result;
}
