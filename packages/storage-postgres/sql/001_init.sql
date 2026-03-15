CREATE TABLE IF NOT EXISTS {{prefix}}user_state (
  user_id text PRIMARY KEY,
  acute_valence double precision NOT NULL,
  acute_arousal double precision NOT NULL,
  acute_updated_at timestamptz NOT NULL,
  chronic_valence double precision NOT NULL,
  chronic_arousal double precision NOT NULL,
  chronic_updated_at timestamptz NOT NULL,
  relationship_trust double precision NOT NULL,
  relationship_familiarity double precision NOT NULL,
  relationship_tension double precision NOT NULL,
  relationship_updated_at timestamptz NOT NULL,
  cause_tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_interaction_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS {{prefix}}emotional_events (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES {{prefix}}user_state(user_id) ON DELETE CASCADE,
  timestamp timestamptz NOT NULL,
  source_message text NOT NULL,
  acute_delta jsonb NOT NULL,
  chronic_delta jsonb,
  relationship_delta jsonb,
  cause_tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  confidence double precision NOT NULL,
  rationale text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS {{prefix}}emotional_events_user_timestamp_idx
  ON {{prefix}}emotional_events (user_id, timestamp DESC);
