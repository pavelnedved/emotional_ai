# @emotional-ai/storage-postgres

Official Postgres storage adapter for `emotional-ai`.

This package keeps database concerns out of the core library while providing a production-oriented persistence path.

## Features

- plain `pg` adapter
- configurable table prefix
- library-owned schema
- direct support for the core `StorageAdapter` contract

## Usage

```ts
import { createEmotionalAI } from "emotional-ai";
import { createPostgresStorage, initializePostgresStorage } from "@emotional-ai/storage-postgres";

const storage = createPostgresStorage({
  connectionString: process.env.DATABASE_URL!,
  tablePrefix: "emotional_ai_"
});

await initializePostgresStorage(storage);

const emotional = createEmotionalAI({
  model,
  storage
});
```

## Schema

This package stores:

- current user state in a single `user_state` table
- append-only event history in an `emotional_events` table

See [`sql/001_init.sql`](/Users/david/projects/emotional_ai/packages/storage-postgres/sql/001_init.sql) for the base schema template.
