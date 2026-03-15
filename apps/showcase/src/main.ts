import {
  createClaudeAdapter,
  createEmotionalAI,
  createInMemoryStorage,
  createOpenAICompatibleAdapter
} from "../../../packages/emotional-ai/src/index.js";

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

async function runOpenAIExample(): Promise<void> {
  const emotional = createEmotionalAI({
    model: createOpenAICompatibleAdapter({
      apiKey: requireEnv("OPENAI_API_KEY"),
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      baseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"
    }),
    storage: createInMemoryStorage()
  });

  const result = await emotional.chat({
    userId: "demo-user",
    messages: [{ role: "user", content: "Why did you forget what I told you?" }],
    debug: true
  });

  console.log("OpenAI-compatible response:");
  console.log(result.message.content);
  console.log(JSON.stringify(result.state, null, 2));
}

async function runClaudeExample(): Promise<void> {
  const emotional = createEmotionalAI({
    model: createClaudeAdapter({
      apiKey: requireEnv("ANTHROPIC_API_KEY"),
      model: process.env.CLAUDE_MODEL ?? "claude-3-5-sonnet-latest"
    }),
    storage: createInMemoryStorage()
  });

  const result = await emotional.chat({
    userId: "demo-user",
    messages: [{ role: "user", content: "I appreciate that you remembered." }],
    debug: true
  });

  console.log("Claude response:");
  console.log(result.message.content);
  console.log(JSON.stringify(result.state, null, 2));
}

async function main(): Promise<void> {
  const provider = process.argv[2] ?? "openai";

  if (provider === "claude") {
    await runClaudeExample();
    return;
  }

  await runOpenAIExample();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
