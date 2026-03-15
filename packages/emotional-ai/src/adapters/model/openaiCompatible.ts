import type {
  ChatMessage,
  ModelAdapter,
  ModelGenerateInput,
  OpenAICompatibleAdapterOptions
} from "../../types/index.js";

type OpenAIMessage = {
  role: ChatMessage["role"];
  content: string;
};

type OpenAIResponse = {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
};

function resolveFetch(fetchImpl?: typeof fetch): typeof fetch {
  const candidate = fetchImpl ?? globalThis.fetch;

  if (!candidate) {
    throw new Error("Fetch implementation is required for the OpenAI-compatible adapter.");
  }

  return candidate;
}

function buildMessages(input: ModelGenerateInput): OpenAIMessage[] {
  const messages: OpenAIMessage[] = [];

  if (input.system) {
    messages.push({
      role: "system",
      content: input.system
    });
  }

  return [...messages, ...input.messages];
}

function extractText(payload: OpenAIResponse): string {
  const content = payload.choices?.[0]?.message?.content;

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => item.text ?? "")
      .join("")
      .trim();
  }

  throw new Error(payload.error?.message ?? "OpenAI-compatible adapter returned no text content.");
}

export function createOpenAICompatibleAdapter(
  options: OpenAICompatibleAdapterOptions
): ModelAdapter {
  const fetchImpl = resolveFetch(options.fetch);
  const baseUrl = (options.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");

  return {
    async generate(input) {
      const response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${options.apiKey}`
        },
        body: JSON.stringify({
          model: options.model,
          messages: buildMessages(input),
          response_format: input.responseFormat === "json" ? { type: "json_object" } : undefined
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI-compatible adapter request failed with status ${response.status}.`);
      }

      const payload = (await response.json()) as OpenAIResponse;

      return {
        text: extractText(payload)
      };
    }
  };
}
