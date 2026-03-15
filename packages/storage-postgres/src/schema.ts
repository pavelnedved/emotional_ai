const DEFAULT_PREFIX = "emotional_ai_";

function validatePrefix(prefix: string): string {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(prefix)) {
    throw new Error("tablePrefix must contain only letters, numbers, and underscores, and must not start with a number.");
  }

  return prefix;
}

export function resolveTablePrefix(prefix?: string): string {
  return validatePrefix(prefix ?? DEFAULT_PREFIX);
}

export function tableNames(prefix?: string): { userState: string; emotionalEvents: string } {
  const resolved = resolveTablePrefix(prefix);

  return {
    userState: `${resolved}user_state`,
    emotionalEvents: `${resolved}emotional_events`
  };
}

export function buildInitSql(prefix?: string): string {
  const resolved = resolveTablePrefix(prefix);

  return [
    `CREATE TABLE IF NOT EXISTS ${resolved}user_state (`,
    "  user_id text PRIMARY KEY,",
    "  acute_valence double precision NOT NULL,",
    "  acute_arousal double precision NOT NULL,",
    "  acute_updated_at timestamptz NOT NULL,",
    "  chronic_valence double precision NOT NULL,",
    "  chronic_arousal double precision NOT NULL,",
    "  chronic_updated_at timestamptz NOT NULL,",
    "  relationship_trust double precision NOT NULL,",
    "  relationship_familiarity double precision NOT NULL,",
    "  relationship_tension double precision NOT NULL,",
    "  relationship_updated_at timestamptz NOT NULL,",
    "  cause_tags jsonb NOT NULL DEFAULT '[]'::jsonb,",
    "  last_interaction_at timestamptz NOT NULL,",
    "  created_at timestamptz NOT NULL DEFAULT now(),",
    "  updated_at timestamptz NOT NULL DEFAULT now()",
    ");",
    "",
    `CREATE TABLE IF NOT EXISTS ${resolved}emotional_events (`,
    "  id uuid PRIMARY KEY,",
    `  user_id text NOT NULL REFERENCES ${resolved}user_state(user_id) ON DELETE CASCADE,`,
    "  timestamp timestamptz NOT NULL,",
    "  source_message text NOT NULL,",
    "  acute_delta jsonb NOT NULL,",
    "  chronic_delta jsonb,",
    "  relationship_delta jsonb,",
    "  cause_tags jsonb NOT NULL DEFAULT '[]'::jsonb,",
    "  confidence double precision NOT NULL,",
    "  rationale text,",
    "  created_at timestamptz NOT NULL DEFAULT now()",
    ");",
    "",
    `CREATE INDEX IF NOT EXISTS ${resolved}emotional_events_user_timestamp_idx`,
    `  ON ${resolved}emotional_events (user_id, timestamp DESC);`
  ].join("\n");
}
