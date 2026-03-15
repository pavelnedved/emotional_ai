import type {
  ChatMessage,
  ClaudeAdapterOptions,
  ModelAdapter,
  ModelGenerateInput
} from "../../types/index.js";

type ClaudeBlock = {
  type: "text";
  text: string;
};

type ClaudeMessage = {
  role: Extract<ChatMessage["role"], "user" | "assistant">;
  content: ClaudeBlock[];
};

type ClaudeResponse = {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
  error?: {
    message?: string;
  };
};

function resolveFetch(fetchImpl?: typeof fetch): typeof fetch {
  const candidate = fetchImpl ?? globalThis.fetch;

  if (!candidate) {
    throw new Error("Fetch implementation is required for the Claude adapter.");
  }

  return candidate;
}

function buildMessages(input: ModelGenerateInput): ClaudeMessage[] {
  return input.messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role as ClaudeMessage["role"],
      content: [{ type: "text", text: message.content }]
    }));
}

function extractText(payload: ClaudeResponse): string {
  const blocks = payload.content ?? [];
  const text = blocks
    .filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error(payload.error?.message ?? "Claude adapter returned no text content.");
  }

  return text;
}

export function createClaudeAdapter(options: ClaudeAdapterOptions): ModelAdapter {
  const fetchImpl = resolveFetch(options.fetch);
  const baseUrl = (options.baseUrl ?? "https://api.anthropic.com").replace(/\/$/, "");

  return {
    async generate(input) {
      const response = await fetchImpl(`${baseUrl}/v1/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": options.apiKey,
          "anthropic-version": options.anthropicVersion ?? "2023-06-01"
        },
        body: JSON.stringify({
          model: options.model,
          max_tokens: 1024,
          system: input.system,
          messages: buildMessages(input)
        })
      });

      if (!response.ok) {
        throw new Error(`Claude adapter request failed with status ${response.status}.`);
      }

      const payload = (await response.json()) as ClaudeResponse;

      return {
        text: extractText(payload)
      };
    }
  };
}
