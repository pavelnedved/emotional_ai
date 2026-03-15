import test from "node:test";
import assert from "node:assert/strict";

import { createClaudeAdapter } from "../src/adapters/model/claude.js";
import { createOpenAICompatibleAdapter } from "../src/adapters/model/openaiCompatible.js";
import { createInMemoryStorage } from "../src/adapters/storage/memory.js";
import { createEmotionalAI } from "../src/public/createEmotionalAI.js";
import type { ModelAdapter, ModelGenerateInput, ModelGenerateResult } from "../src/types/index.js";

class MockModel implements ModelAdapter {
  async generate(input: ModelGenerateInput): Promise<ModelGenerateResult> {
    if (input.responseFormat === "json" && input.system?.includes("emotional state interpreter")) {
      return {
        text: JSON.stringify({
          acuteDelta: {
            valence: -0.3,
            arousal: 0.4
          },
          relationshipDelta: {
            trust: -0.1,
            tension: 0.2
          },
          causeTags: ["frustration"],
          confidence: 0.8,
          rationale: "User expressed dissatisfaction."
        })
      };
    }

    if (input.responseFormat === "json") {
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
  assert.equal(result.state.causeTags[0], "frustration");
  assert.equal(result.debug?.interpretation.confidence, 0.8);

  const stored = await emotional.getState("user-1");
  assert.ok(stored);
  assert.equal(stored?.acuteAffect.valence, -0.3);
  assert.ok(Math.abs((stored?.relationship.tension ?? 0) - 0.08) < 1e-9);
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
