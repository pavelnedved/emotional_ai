import type { EmotionalEvent } from "../types/index.js";

export function summarizeEvents(events: EmotionalEvent[]): string[] {
  return events.map((event) => {
    const tags = event.causeTags.join(", ") || "none";
    return `${event.timestamp}: ${tags} | acute(${event.acuteDelta.valence.toFixed(2)}, ${event.acuteDelta.arousal.toFixed(2)})`;
  });
}
