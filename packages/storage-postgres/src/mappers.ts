import type { EmotionalEvent, UserEmotionalState } from "emotional-ai";

type StateRow = {
  user_id: string;
  acute_valence: number;
  acute_arousal: number;
  acute_updated_at: string | Date;
  chronic_valence: number;
  chronic_arousal: number;
  chronic_updated_at: string | Date;
  relationship_trust: number;
  relationship_familiarity: number;
  relationship_tension: number;
  relationship_updated_at: string | Date;
  cause_tags: string[] | unknown;
  last_interaction_at: string | Date;
};

type EventRow = {
  id: string;
  user_id: string;
  timestamp: string | Date;
  source_message: string;
  acute_delta: { valence: number; arousal: number } | string;
  chronic_delta?: { valence: number; arousal: number } | string | null;
  relationship_delta?: Record<string, number> | string | null;
  cause_tags: string[] | unknown;
  confidence: number;
  rationale?: string | null;
};

function normalizeTimestamp(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function parseJsonValue<T>(value: T | string | unknown): T {
  if (typeof value === "string") {
    return JSON.parse(value) as T;
  }

  return value as T;
}

function normalizeTags(value: string[] | unknown): string[] {
  const parsed = parseJsonValue<string[] | unknown>(value);
  return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
}

export function mapStateRow(row: StateRow): UserEmotionalState {
  return {
    userId: row.user_id,
    acuteAffect: {
      valence: row.acute_valence,
      arousal: row.acute_arousal,
      updatedAt: normalizeTimestamp(row.acute_updated_at)
    },
    chronicAffect: {
      valence: row.chronic_valence,
      arousal: row.chronic_arousal,
      updatedAt: normalizeTimestamp(row.chronic_updated_at)
    },
    relationship: {
      trust: row.relationship_trust,
      familiarity: row.relationship_familiarity,
      tension: row.relationship_tension,
      updatedAt: normalizeTimestamp(row.relationship_updated_at)
    },
    causeTags: normalizeTags(row.cause_tags),
    lastInteractionAt: normalizeTimestamp(row.last_interaction_at)
  };
}

export function mapEventRow(row: EventRow): EmotionalEvent {
  const acuteDelta = parseJsonValue<{ valence: number; arousal: number }>(row.acute_delta);
  const event: EmotionalEvent = {
    id: row.id,
    userId: row.user_id,
    timestamp: normalizeTimestamp(row.timestamp),
    sourceMessage: row.source_message,
    acuteDelta,
    causeTags: normalizeTags(row.cause_tags),
    confidence: row.confidence
  };

  if (row.chronic_delta) {
    event.chronicDelta = parseJsonValue<{ valence: number; arousal: number }>(row.chronic_delta);
  }

  if (row.relationship_delta) {
    event.relationshipDelta = parseJsonValue<Record<string, number>>(row.relationship_delta);
  }

  if (row.rationale) {
    event.rationale = row.rationale;
  }

  return event;
}
