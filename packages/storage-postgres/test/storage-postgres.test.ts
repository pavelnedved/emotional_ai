import assert from "node:assert/strict";
import test from "node:test";

import { mapEventRow, mapStateRow } from "../src/mappers.js";
import { buildInitSql, resolveTablePrefix } from "../src/schema.js";
import { createPostgresStorage, initializePostgresStorage } from "../src/storage.js";
import type { Queryable } from "../src/types.js";

class MockQueryable implements Queryable {
  readonly calls: Array<{ text: string; params?: unknown[] }> = [];

  async query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }> {
    this.calls.push({ text, params });

    if (text.includes("SELECT *") && text.includes("user_state")) {
      return {
        rows: [
          {
            user_id: "user-1",
            acute_valence: -0.2,
            acute_arousal: 0.4,
            acute_updated_at: "2026-03-14T12:00:00.000Z",
            chronic_valence: -0.1,
            chronic_arousal: 0.2,
            chronic_updated_at: "2026-03-14T12:00:00.000Z",
            relationship_trust: 0.5,
            relationship_familiarity: 0.3,
            relationship_tension: 0.1,
            relationship_updated_at: "2026-03-14T12:00:00.000Z",
            cause_tags: ["frustration"],
            last_interaction_at: "2026-03-14T12:00:00.000Z"
          }
        ]
      };
    }

    if (text.includes("SELECT *") && text.includes("emotional_events")) {
      return {
        rows: [
          {
            id: "7f73aef2-0a57-4129-a3d4-7281e7fa2d32",
            user_id: "user-1",
            timestamp: "2026-03-14T12:00:00.000Z",
            source_message: "hello",
            acute_delta: { valence: 0.2, arousal: 0.3 },
            chronic_delta: null,
            relationship_delta: { trust: 0.1 },
            cause_tags: ["positive_interaction"],
            confidence: 0.8,
            rationale: "Helpful interaction"
          }
        ]
      };
    }

    return { rows: [] };
  }

  async end(): Promise<void> {
    return;
  }
}

test("buildInitSql applies the configured prefix", () => {
  const sql = buildInitSql("custom_");

  assert.match(sql, /custom_user_state/);
  assert.match(sql, /custom_emotional_events/);
});

test("resolveTablePrefix rejects invalid names", () => {
  assert.throws(() => resolveTablePrefix("bad-prefix"), /tablePrefix/);
});

test("createPostgresStorage reads and maps state and events", async () => {
  const pool = new MockQueryable();
  const storage = createPostgresStorage({
    pool,
    tablePrefix: "emo_"
  });

  const state = await storage.getState("user-1");
  const events = await storage.getRelevantEvents("user-1", 5);

  assert.equal(state?.userId, "user-1");
  assert.equal(state?.relationship.familiarity, 0.3);
  assert.equal(events[0]?.relationshipDelta?.trust, 0.1);
  assert.match(pool.calls[0]?.text ?? "", /emo_user_state/);
  assert.match(pool.calls[1]?.text ?? "", /emo_emotional_events/);
});

test("initializePostgresStorage executes schema SQL", async () => {
  const pool = new MockQueryable();
  const storage = createPostgresStorage({
    pool
  });

  await initializePostgresStorage(storage);

  assert.match(pool.calls[0]?.text ?? "", /CREATE TABLE IF NOT EXISTS emotional_ai_user_state/);
});

test("saveState and appendEvent write JSON payloads", async () => {
  const pool = new MockQueryable();
  const storage = createPostgresStorage({
    pool
  });

  await storage.saveState("user-1", {
    userId: "user-1",
    acuteAffect: {
      valence: -0.2,
      arousal: 0.5,
      updatedAt: "2026-03-14T12:00:00.000Z"
    },
    chronicAffect: {
      valence: -0.1,
      arousal: 0.2,
      updatedAt: "2026-03-14T12:00:00.000Z"
    },
    relationship: {
      trust: 0.4,
      familiarity: 0.3,
      tension: 0.2,
      updatedAt: "2026-03-14T12:00:00.000Z"
    },
    causeTags: ["frustration"],
    lastInteractionAt: "2026-03-14T12:00:00.000Z"
  });

  await storage.appendEvent("user-1", {
    id: "7f73aef2-0a57-4129-a3d4-7281e7fa2d32",
    userId: "user-1",
    timestamp: "2026-03-14T12:00:00.000Z",
    sourceMessage: "hello",
    acuteDelta: { valence: 0.2, arousal: 0.1 },
    causeTags: ["positive_interaction"],
    confidence: 0.7
  });

  assert.match(pool.calls[0]?.text ?? "", /INSERT INTO emotional_ai_user_state/);
  assert.equal(pool.calls[0]?.params?.[11], JSON.stringify(["frustration"]));
  assert.match(pool.calls[1]?.text ?? "", /INSERT INTO emotional_ai_emotional_events/);
  assert.equal(pool.calls[1]?.params?.[4], JSON.stringify({ valence: 0.2, arousal: 0.1 }));
});

test("mappers normalize state and event rows", () => {
  const state = mapStateRow({
    user_id: "user-1",
    acute_valence: -0.2,
    acute_arousal: 0.4,
    acute_updated_at: new Date("2026-03-14T12:00:00.000Z"),
    chronic_valence: -0.1,
    chronic_arousal: 0.1,
    chronic_updated_at: "2026-03-14T12:00:00.000Z",
    relationship_trust: 0.5,
    relationship_familiarity: 0.2,
    relationship_tension: 0.3,
    relationship_updated_at: "2026-03-14T12:00:00.000Z",
    cause_tags: ["tag_a"],
    last_interaction_at: "2026-03-14T12:00:00.000Z"
  });

  const event = mapEventRow({
    id: "7f73aef2-0a57-4129-a3d4-7281e7fa2d32",
    user_id: "user-1",
    timestamp: "2026-03-14T12:00:00.000Z",
    source_message: "hello",
    acute_delta: "{\"valence\":0.2,\"arousal\":0.3}",
    chronic_delta: null,
    relationship_delta: "{\"trust\":0.1}",
    cause_tags: ["tag_b"],
    confidence: 0.8,
    rationale: "Useful"
  });

  assert.equal(state.acuteAffect.updatedAt, "2026-03-14T12:00:00.000Z");
  assert.equal(event.acuteDelta.arousal, 0.3);
  assert.equal(event.relationshipDelta?.trust, 0.1);
});
