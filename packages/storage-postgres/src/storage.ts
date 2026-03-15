import { Pool } from "pg";
import type { EmotionalEvent, UserEmotionalState } from "emotional-ai";

import { mapEventRow, mapStateRow } from "./mappers.js";
import { buildInitSql, resolveTablePrefix, tableNames } from "./schema.js";
import type { CreatePostgresStorageOptions, PostgresStorage, Queryable } from "./types.js";

function resolveQueryable(options: CreatePostgresStorageOptions): { queryable: Queryable; ownsPool: boolean } {
  if ((options.pool && options.connectionString) || (!options.pool && !options.connectionString)) {
    throw new Error("Provide exactly one of pool or connectionString.");
  }

  if (options.pool) {
    return {
      queryable: options.pool,
      ownsPool: false
    };
  }

  return {
    queryable: new Pool({ connectionString: options.connectionString }),
    ownsPool: true
  };
}

function stringifyJson(value: unknown): string {
  return JSON.stringify(value);
}

export function createPostgresStorage(options: CreatePostgresStorageOptions): PostgresStorage {
  const prefix = resolveTablePrefix(options.tablePrefix);
  const tables = tableNames(prefix);
  const { queryable, ownsPool } = resolveQueryable(options);

  return {
    async getState(userId) {
      const result = await queryable.query(
        `SELECT * FROM ${tables.userState} WHERE user_id = $1`,
        [userId]
      );

      const row = result.rows[0];
      return row ? mapStateRow(row as never) : null;
    },

    async saveState(userId, state) {
      await queryable.query(
        [
          `INSERT INTO ${tables.userState} (`,
          "  user_id,",
          "  acute_valence,",
          "  acute_arousal,",
          "  acute_updated_at,",
          "  chronic_valence,",
          "  chronic_arousal,",
          "  chronic_updated_at,",
          "  relationship_trust,",
          "  relationship_familiarity,",
          "  relationship_tension,",
          "  relationship_updated_at,",
          "  cause_tags,",
          "  last_interaction_at,",
          "  updated_at",
          ") VALUES (",
          "  $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, now()",
          ")",
          "ON CONFLICT (user_id) DO UPDATE SET",
          "  acute_valence = EXCLUDED.acute_valence,",
          "  acute_arousal = EXCLUDED.acute_arousal,",
          "  acute_updated_at = EXCLUDED.acute_updated_at,",
          "  chronic_valence = EXCLUDED.chronic_valence,",
          "  chronic_arousal = EXCLUDED.chronic_arousal,",
          "  chronic_updated_at = EXCLUDED.chronic_updated_at,",
          "  relationship_trust = EXCLUDED.relationship_trust,",
          "  relationship_familiarity = EXCLUDED.relationship_familiarity,",
          "  relationship_tension = EXCLUDED.relationship_tension,",
          "  relationship_updated_at = EXCLUDED.relationship_updated_at,",
          "  cause_tags = EXCLUDED.cause_tags,",
          "  last_interaction_at = EXCLUDED.last_interaction_at,",
          "  updated_at = now()"
        ].join("\n"),
        [
          userId,
          state.acuteAffect.valence,
          state.acuteAffect.arousal,
          state.acuteAffect.updatedAt,
          state.chronicAffect.valence,
          state.chronicAffect.arousal,
          state.chronicAffect.updatedAt,
          state.relationship.trust,
          state.relationship.familiarity,
          state.relationship.tension,
          state.relationship.updatedAt,
          stringifyJson(state.causeTags),
          state.lastInteractionAt
        ]
      );
    },

    async resetState(userId) {
      await queryable.query(`DELETE FROM ${tables.userState} WHERE user_id = $1`, [userId]);
    },

    async appendEvent(userId, event) {
      await queryable.query(
        [
          `INSERT INTO ${tables.emotionalEvents} (`,
          "  id,",
          "  user_id,",
          "  timestamp,",
          "  source_message,",
          "  acute_delta,",
          "  chronic_delta,",
          "  relationship_delta,",
          "  cause_tags,",
          "  confidence,",
          "  rationale",
          ") VALUES (",
          "  $1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9, $10",
          ")"
        ].join("\n"),
        [
          event.id,
          userId,
          event.timestamp,
          event.sourceMessage,
          stringifyJson(event.acuteDelta),
          event.chronicDelta ? stringifyJson(event.chronicDelta) : null,
          event.relationshipDelta ? stringifyJson(event.relationshipDelta) : null,
          stringifyJson(event.causeTags),
          event.confidence,
          event.rationale ?? null
        ]
      );
    },

    async getRelevantEvents(userId, limit) {
      const result = await queryable.query(
        `SELECT * FROM ${tables.emotionalEvents} WHERE user_id = $1 ORDER BY timestamp DESC LIMIT $2`,
        [userId, limit]
      );

      return result.rows.map((row) => mapEventRow(row as never));
    },

    async close() {
      if (ownsPool && typeof queryable.end === "function") {
        await queryable.end();
      }
    },

    getTablePrefix() {
      return prefix;
    },

    getQueryable() {
      return queryable;
    }
  };
}

export async function initializePostgresStorage(storage: Pick<PostgresStorage, "getQueryable" | "getTablePrefix">): Promise<void> {
  await storage.getQueryable().query(buildInitSql(storage.getTablePrefix()));
}

export async function initializePostgresStorageFromOptions(
  options: CreatePostgresStorageOptions
): Promise<PostgresStorage> {
  const storage = createPostgresStorage(options);
  await initializePostgresStorage(storage);
  return storage;
}

export type { CreatePostgresStorageOptions, PostgresStorage, Queryable };
export type { EmotionalEvent, UserEmotionalState };
