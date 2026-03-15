# Showcase

This app exists to demonstrate the library as a consumer, not to add runtime logic to the core package.

Current usage:

```bash
npm run dev -w showcase
npm run dev -w showcase -- claude
```

Required environment variables:

- `OPENAI_API_KEY` for the OpenAI-compatible path
- `ANTHROPIC_API_KEY` for the Claude path

The current showcase uses in-memory storage to keep setup simple.
A future version can switch to `@emotional-ai/storage-postgres` without changing the core library API.
