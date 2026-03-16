import test from "node:test";
import assert from "node:assert/strict";

import { createClaudeAdapter } from "../src/adapters/model/claude.js";
import { createOpenAICompatibleAdapter } from "../src/adapters/model/openaiCompatible.js";
import { createInMemoryStorage } from "../src/adapters/storage/memory.js";
import { createEmotionalAI } from "../src/public/createEmotionalAI.js";
import type { ModelAdapter, ModelGenerateInput, ModelGenerateResult } from "../src/types/index.js";

class MockModel implements ModelAdapter {
  async generate(input: ModelGenerateInput): Promise<ModelGenerateResult> {
    const latestContent = input.messages[input.messages.length - 1]?.content.toLowerCase() ?? "";

    if (input.responseFormat === "json" && input.system?.includes("user emotion perception model")) {
      if (latestContent.includes("overwhelmed") || latestContent.includes("exhausted")) {
        return {
          text: JSON.stringify({
            primaryEmotion: "distress",
            interactionType: "vulnerability",
            target: "self",
            intensity: 0.82,
            confidence: 0.92,
            signals: ["distress", "support_signal"],
            rationale: "The user is disclosing distress and seeking support."
          })
        };
      }

      if (latestContent.includes("helpful") || latestContent.includes("appreciate") || latestContent.includes("thanks")) {
        return {
          text: JSON.stringify({
            primaryEmotion: "gratitude",
            interactionType: "appreciation",
            target: "assistant",
            intensity: 0.7,
            confidence: 0.9,
            signals: ["gratitude", "positive_feedback"],
            rationale: "The user is expressing appreciation toward the assistant."
          })
        };
      }

      if (latestContent.includes("hate you") || latestContent.includes("idiot")) {
        return {
          text: JSON.stringify({
            primaryEmotion: "hostility",
            interactionType: "hostility",
            target: "assistant",
            intensity: 0.9,
            confidence: 0.95,
            signals: ["hostility", "assistant_directed"],
            rationale: "The user is using hostile language directed at the assistant."
          })
        };
      }

      return {
        text: JSON.stringify({
          primaryEmotion: "frustration",
          interactionType: "complaint",
          target: "assistant",
          intensity: 0.78,
          confidence: 0.9,
          signals: ["frustration", "assistant_directed"],
          rationale: "The user is expressing dissatisfaction toward the assistant."
        })
      };
    }

    if (input.responseFormat === "json" && input.system?.includes("interaction appraisal model")) {
      if (latestContent.includes("overwhelmed") || latestContent.includes("exhausted")) {
        return {
          text: JSON.stringify({
            assistantOrientation: "care",
            relationshipSignal: "support",
            attentionalDemand: 0.88,
            responseIntent: "support",
            confidence: 0.9,
            rationale: "The assistant should become caring and attentive."
          })
        };
      }

      if (latestContent.includes("helpful") || latestContent.includes("appreciate") || latestContent.includes("thanks")) {
        return {
          text: JSON.stringify({
            assistantOrientation: "warmth",
            relationshipSignal: "reinforcement",
            attentionalDemand: 0.35,
            responseIntent: "answer",
            confidence: 0.9,
            rationale: "The interaction reinforces trust and warmth."
          })
        };
      }

      if (latestContent.includes("hate you") || latestContent.includes("idiot")) {
        return {
          text: JSON.stringify({
            assistantOrientation: "caution",
            relationshipSignal: "risk",
            attentionalDemand: 0.92,
            responseIntent: "boundary",
            confidence: 0.94,
            rationale: "The assistant should remain controlled and guarded."
          })
        };
      }

      return {
        text: JSON.stringify({
          assistantOrientation: "repair",
          relationshipSignal: "strain",
          attentionalDemand: 0.84,
          responseIntent: "repair",
          confidence: 0.9,
          rationale: "The assistant should become repair-oriented."
        })
      };
    }

    if (input.responseFormat === "json") {
      if (latestContent.includes("overwhelmed") || latestContent.includes("exhausted")) {
        return {
          text: JSON.stringify({
            priority: "support the user while reducing cognitive load",
            stance: "gentle and attentive",
            toneGuidance: "warm and clear",
            memoryFocus: [],
            replyStrategy: "support first, then offer a direct next step"
          })
        };
      }

      if (latestContent.includes("helpful") || latestContent.includes("appreciate") || latestContent.includes("thanks")) {
        return {
          text: JSON.stringify({
            priority: "be helpful and reinforce trust",
            stance: "warm and appreciative",
            toneGuidance: "clear and lightly relational",
            memoryFocus: [],
            replyStrategy: "acknowledge the positive interaction and continue helping directly"
          })
        };
      }

      if (latestContent.includes("hate you") || latestContent.includes("idiot")) {
        return {
          text: JSON.stringify({
            priority: "stay controlled while preserving boundaries",
            stance: "calm and firm",
            toneGuidance: "plain and non-reactive",
            memoryFocus: [],
            replyStrategy: "maintain boundaries and answer only what is useful"
          })
        };
      }

      return {
        text: JSON.stringify({
          priority: "repair friction while answering",
          stance: "calm and helpful",
          toneGuidance: "steady and direct",
          memoryFocus: [],
          replyStrategy: "acknowledge the issue and answer directly"
        })
      };
    }

    return {
      text: "I hear the frustration. Here is a direct answer."
    };
  }
}

test("chat persists emotional state and returns assistant output", async () => {
  const emotional = createEmotionalAI({
    model: new MockModel(),
    storage: createInMemoryStorage(),
    now: () => new Date("2026-03-14T12:00:00.000Z")
  });

  const result = await emotional.chat({
    userId: "user-1",
    messages: [{ role: "user", content: "Why did you forget what I said?" }],
    debug: true
  });

  assert.equal(result.message.role, "assistant");
  assert.match(result.message.content, /direct answer/i);
  assert.equal(result.debug?.perception.interactionType, "complaint");
  assert.equal(result.debug?.appraisal.assistantOrientation, "repair");
  assert.equal(result.debug?.interpretation.confidence, 0.9);

  const stored = await emotional.getState("user-1");
  assert.ok(stored);
  assert.ok((stored?.acuteAffect.valence ?? 0) < 0);
  assert.ok((stored?.relationship.tension ?? 0) > 0);
});

test("resetState clears persisted state", async () => {
  const emotional = createEmotionalAI({
    model: new MockModel(),
    storage: createInMemoryStorage(),
    now: () => new Date("2026-03-14T12:00:00.000Z")
  });

  await emotional.chat({
    userId: "user-2",
    messages: [{ role: "user", content: "Hello there" }]
  });

  assert.ok(await emotional.getState("user-2"));

  await emotional.resetState("user-2");

  assert.equal(await emotional.getState("user-2"), null);
});

test("openai-compatible adapter calls chat completions and extracts text", async () => {
  let requestUrl = "";
  let requestBody = "";

  const adapter = createOpenAICompatibleAdapter({
    apiKey: "test-key",
    model: "gpt-test",
    baseUrl: "https://example.com/v1",
    fetch: async (input, init) => {
      requestUrl = String(input);
      requestBody = String(init?.body ?? "");

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: "hello from openai-compatible"
              }
            }
          ]
        }),
        { status: 200 }
      );
    }
  });

  const result = await adapter.generate({
    system: "system prompt",
    messages: [{ role: "user", content: "Say hello" }],
    responseFormat: "json"
  });

  assert.equal(requestUrl, "https://example.com/v1/chat/completions");
  assert.match(requestBody, /"model":"gpt-test"/);
  assert.match(requestBody, /"response_format":\{"type":"json_object"\}/);
  assert.equal(result.text, "hello from openai-compatible");
});

test("claude adapter calls messages API and extracts text", async () => {
  let requestUrl = "";
  let requestBody = "";

  const adapter = createClaudeAdapter({
    apiKey: "test-key",
    model: "claude-test",
    baseUrl: "https://example.com",
    fetch: async (input, init) => {
      requestUrl = String(input);
      requestBody = String(init?.body ?? "");

      return new Response(
        JSON.stringify({
          content: [
            {
              type: "text",
              text: "hello from claude"
            }
          ]
        }),
        { status: 200 }
      );
    }
  });

  const result = await adapter.generate({
    system: "system prompt",
    messages: [{ role: "user", content: "Say hello" }],
    responseFormat: "text"
  });

  assert.equal(requestUrl, "https://example.com/v1/messages");
  assert.match(requestBody, /"model":"claude-test"/);
  assert.match(requestBody, /"system":"system prompt"/);
  assert.equal(result.text, "hello from claude");
});

test("vulnerable user message increases care rather than mirrored negativity", async () => {
  const emotional = createEmotionalAI({
    model: new MockModel(),
    storage: createInMemoryStorage(),
    now: () => new Date("2026-03-14T12:00:00.000Z")
  });

  const result = await emotional.chat({
    userId: "user-3",
    messages: [{ role: "user", content: "I'm overwhelmed and exhausted." }],
    debug: true
  });

  assert.equal(result.debug?.perception.interactionType, "vulnerability");
  assert.equal(result.debug?.appraisal.assistantOrientation, "care");
  assert.ok((result.state.acuteAffect.valence ?? 0) >= 0);
  assert.ok((result.state.relationship.tension ?? 0) <= 0.01);
});

test("appreciation reinforces trust and warmth", async () => {
  const emotional = createEmotionalAI({
    model: new MockModel(),
    storage: createInMemoryStorage(),
    now: () => new Date("2026-03-14T12:00:00.000Z")
  });

  const result = await emotional.chat({
    userId: "user-4",
    messages: [{ role: "user", content: "Thanks, that was really helpful and I appreciate it." }],
    debug: true
  });

  assert.equal(result.debug?.perception.interactionType, "appreciation");
  assert.equal(result.debug?.appraisal.assistantOrientation, "warmth");
  assert.ok((result.state.relationship.trust ?? 0) > 0.5);
  assert.ok((result.state.acuteAffect.valence ?? 0) > 0);
});

test("hostility raises caution and tension without requiring mirrored anger labels", async () => {
  const emotional = createEmotionalAI({
    model: new MockModel(),
    storage: createInMemoryStorage(),
    now: () => new Date("2026-03-14T12:00:00.000Z")
  });

  const result = await emotional.chat({
    userId: "user-5",
    messages: [{ role: "user", content: "You are an idiot. I hate you." }],
    debug: true
  });

  assert.equal(result.debug?.perception.interactionType, "hostility");
  assert.equal(result.debug?.appraisal.assistantOrientation, "caution");
  assert.ok((result.state.relationship.tension ?? 0) > 0.1);
  assert.ok((result.state.relationship.trust ?? 1) < 0.5);
});
