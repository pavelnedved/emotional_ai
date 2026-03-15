# Emotional AI Design Plan

## Scope

This document proposes a TypeScript prototype for a portable emotional orchestration library that wraps an existing LLM client and adds:

- persistent emotional state
- decay across time
- relationship-aware user memory
- multi-pass emotional interpretation
- emotion-informed response planning

The public API should remain lightweight even if the internal system is complex.

## Product Shape

The prototype should be a TypeScript library rather than a full application.

Target developer experience:

```ts
import { createEmotionalAI } from "emotional-ai"

const emotional = createEmotionalAI({
  model: openAIAdapter(client),
  storage: sqliteStorage(),
})

const result = await emotional.chat({
  userId: "user_123",
  messages: [
    { role: "user", content: "Why did you forget what I told you?" }
  ]
})
```

The caller should still feel like they are making a standard chat completion request.

## v1 Goals

The prototype should validate three things:

1. Emotional state can persist per user.
2. Emotional state can fade differently across layers.
3. Emotional state can change retrieval, planning, or response behavior in observable ways.

## Non-Goals

For v1, avoid:

- training custom models
- full multimodal emotion detection
- rich agent tool ecosystems
- complex plugin systems
- too many public configuration knobs

## Architecture Overview

The system should be split into a thin public API and a deeper internal engine.

### Public Layer

Responsibilities:

- expose `createEmotionalAI`
- expose `chat`
- expose limited inspection APIs such as `getState`

Recommended public API:

```ts
type EmotionalAI = {
  chat(input: ChatInput): Promise<ChatResult>
  getState(userId: string): Promise<UserEmotionalState | null>
  resetState(userId: string): Promise<void>
}
```

### Core Engine

Responsibilities:

- orchestration flow
- emotional state transitions
- decay calculations
- memory selection
- response planning coordination

This is where most complexity should live.

### Model Adapter Layer

The engine should depend on a provider-agnostic interface.

Example:

```ts
type ModelAdapter = {
  generate(input: ModelGenerateInput): Promise<ModelGenerateResult>
}
```

Adapters can later wrap:

- OpenAI
- Anthropic
- Gemini
- OpenAI-compatible APIs
- local inference backends

### Storage Adapter Layer

State and memory persistence should also be abstracted.

Example:

```ts
type StorageAdapter = {
  getState(userId: string): Promise<UserEmotionalState | null>
  saveState(userId: string, state: UserEmotionalState): Promise<void>
  appendEvent(userId: string, event: EmotionalEvent): Promise<void>
  getRelevantEvents(input: EventQuery): Promise<EmotionalEvent[]>
}
```

Initial implementations:

- in-memory storage for tests and demos
- SQLite for local development

## Internal Request Flow

For each `chat()` call:

1. Load current user state from storage.
2. Apply time-based decay before interpreting the new message.
3. Retrieve relevant recent events and memory summaries.
4. Run emotional interpretation pass.
5. Apply deterministic state transition rules.
6. Persist updated state and event record.
7. Run response planning pass.
8. Run final response generation pass.
9. Return response, plus optional debug metadata.

This design allows emotion to affect behavior before the final response is generated.

## Multi-Pass LLM Flow

### Pass 1: Emotional Interpretation

Purpose:

- interpret the latest interaction
- propose emotional deltas
- identify likely causes

Input:

- latest user message
- selected conversation history
- current emotional state after decay
- relevant emotional event summaries

Output:

- `acuteDelta`
- optional `chronicDelta`
- optional `relationshipDelta`
- `causeTags`
- `confidence`
- short rationale

### Pass 2: Response Planning

Purpose:

- decide what matters most in this turn
- determine stance and tone
- choose what unresolved emotional context should stay active

Input:

- updated emotional state
- retrieved memories/events
- latest conversation

Output:

- `priority`
- `stance`
- `toneGuidance`
- `memoryFocus`
- `replyStrategy`

### Pass 3: Final Generation

Purpose:

- produce the user-facing response

Input:

- current messages
- response plan
- selected memory context
- output constraints

Output:

- final assistant message

## State Schema

The prototype should use a minimal but explicit per-user schema.

```ts
type Affect2D = {
  valence: number
  arousal: number
  updatedAt: string
}

type RelationshipTraits = {
  trust: number
  familiarity: number
  tension: number
  updatedAt: string
}

type UserEmotionalState = {
  userId: string
  acuteAffect: Affect2D
  chronicAffect: Affect2D
  relationship: RelationshipTraits
  causeTags: string[]
  lastInteractionAt: string
}
```

Value ranges should be normalized and documented.
Suggested v1 ranges:

- `valence`: `-1` to `1`
- `arousal`: `0` to `1`
- relationship traits: `0` to `1`

## Event Schema

Event records should support explainability and future retrieval.

```ts
type EmotionalEvent = {
  id: string
  userId: string
  timestamp: string
  sourceMessage: string
  acuteDelta: { valence: number; arousal: number }
  chronicDelta?: { valence: number; arousal: number }
  relationshipDelta?: Partial<{
    trust: number
    familiarity: number
    tension: number
  }>
  causeTags: string[]
  confidence: number
  rationale?: string
}
```

## State Transition Rules

The LLM should propose updates.
Code should govern how those updates affect stored state.

Core rules:

- decay acute affect every request based on elapsed time
- decay chronic affect more slowly
- update chronic affect using a damped function of repeated or strong acute signals
- update trust/familiarity/tension conservatively
- clamp all values to valid ranges
- record cause tags for explainability

This keeps the system stable and testable.

## Suggested Decay Model

The exact math can change later, but v1 should keep it simple and explicit.

Example:

- acute valence and arousal decay exponentially toward neutral baseline
- chronic affect decays slowly toward baseline
- trust and familiarity decay very slowly or not at all by default
- tension decays slowly unless reinforced

All decay should be computed from timestamps, not by background jobs.

## Memory and Salience

Emotion should influence memory retrieval rather than only response wording.

Initial retrieval priorities:

- recent high-intensity events
- events with matching cause tags
- unresolved high-tension interactions
- events involving trust shifts

The first retrieval implementation can be simple and heuristic.
Vector search can come later if needed.

## Public Modes

To support adoption, v1 should include two modes.

### Passive Mode

The system updates and stores emotional state, but minimally affects output generation.
Useful for inspection and evaluation.

### Active Mode

The system uses emotional state to bias memory retrieval and response planning.
Useful for experiments and full behavior changes.

## Observability

This project will be hard to debug without inspection tools.
Build observability into v1.

Recommended debug outputs:

- old state
- decayed pre-update state
- interpretation result
- applied transitions
- final persisted state
- retrieved event summaries
- response plan

This can be hidden by default and exposed through a debug flag.

## Proposed Repository Structure

```text
src/
  index.ts
  public/
    createEmotionalAI.ts
  core/
    orchestrator.ts
    config.ts
  state/
    schema.ts
    decay.ts
    transitions.ts
  memory/
    events.ts
    retrieval.ts
  interpreters/
    emotionInterpreter.ts
    responsePlanner.ts
    prompts/
  generation/
    finalResponse.ts
  adapters/
    model/
      types.ts
      openai.ts
      anthropic.ts
      gemini.ts
    storage/
      types.ts
      memory.ts
      sqlite.ts
  types/
    chat.ts
    events.ts
  eval/
    scenarios/
```

## Prototype Implementation Order

### Phase 1: Core Scaffolding

- initialize TypeScript project
- define public API
- define model adapter interface
- define storage adapter interface
- define state and event schemas

### Phase 2: Emotional State Engine

- implement decay functions
- implement transition application
- implement validation and clamping
- implement in-memory storage adapter

### Phase 3: LLM Interpretation Flow

- implement emotional interpretation pass
- implement structured JSON parsing
- implement response planning pass

### Phase 4: End-to-End Chat Wrapper

- orchestrate all passes in `chat()`
- persist events and state
- return final response

### Phase 5: Evaluation

- add deterministic scenario tests
- compare passive vs active mode outputs
- inspect whether emotional state changes retrieval and planning

## Testing Strategy

Tests should focus on system behavior, not just unit coverage.

Important tests:

- decay behaves correctly over elapsed time
- repeated acute events influence chronic state
- trust and tension do not overreact to one weak signal
- state stays within bounds
- active mode changes planning compared with passive mode
- storage adapters preserve exact state across calls

Where possible, use mocked model outputs to make tests deterministic.

## Key Design Risks

### Risk 1: Emotion Becomes Only Tone

Mitigation:

- make retrieval and planning depend on emotional state

### Risk 2: LLM Overwrites State Inconsistently

Mitigation:

- LLM proposes deltas
- deterministic code applies transitions

### Risk 3: State Model Is Too Small

Mitigation:

- keep v1 minimal
- add auxiliary traits only after evidence

### Risk 4: API Becomes Too Heavy

Mitigation:

- keep public entry point minimal
- hide internals behind sensible defaults

## Open Questions

- Should response planning always be a separate pass, or optional for latency-sensitive use cases?
- How much history should be passed to the emotional interpreter by default?
- Should cause tags be fixed enums in v1?
- Should relationship traits include only trust, familiarity, and tension, or fewer?
- How should passive mode expose observability to developers?

## Immediate Next Step

The next practical step is to turn this design into a project scaffold:

- initialize a TypeScript package
- define the core types
- implement the wrapper entry point
- add an in-memory state adapter
- mock the multi-pass orchestration flow

That would create a usable prototype base without committing too early to one model provider or database.
