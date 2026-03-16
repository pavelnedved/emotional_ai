# Emotional AI To Do

## Purpose

This file records concept-to-implementation gaps discovered by comparing:

- `[CONCEPT.md](/Users/david/projects/emotional_ai/CONCEPT.md)`
- current library code under `[packages/emotional-ai](/Users/david/projects/emotional_ai/packages/emotional-ai)`

This is not a changelog of completed work.
It is a running to-do list for bringing the implementation closer to the project's concept.

## Comparison Summary

The current implementation already has the right broad shape:

- persistent per-user emotional state in `[types/index.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/types/index.ts)`
- deterministic decay and transitions in `[decay.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/state/decay.ts)` and `[transitions.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/state/transitions.ts)`
- a multi-pass orchestration flow in `[orchestrator.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/core/orchestrator.ts)`
- separate interpretation and response-planning passes in `[emotionInterpreter.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/emotionInterpreter.ts)` and `[responsePlanner.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/responsePlanner.ts)`

The main gap is conceptual precision.

The implementation currently comes closer to:

- detecting the emotional content of the latest interaction
- converting that into broad affect deltas
- using those deltas to guide response tone

The concept in `[CONCEPT.md](/Users/david/projects/emotional_ai/CONCEPT.md)` requires a stronger separation between:

- perceived user emotion
- appraised meaning for the AI
- the AI's resulting internal emotional state
- the behavioral response for the turn

## Current Strengths

### 1. The orchestration order is directionally correct

`[orchestrator.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/core/orchestrator.ts)` already follows a useful sequence:

1. load state
2. apply decay
3. interpret the latest interaction
4. apply state transitions
5. persist updated state and event
6. plan the response
7. generate the final message

That matches the project concept better than a single-pass emotional style prompt would.

### 2. The system already distinguishes short-term, long-term, and relationship state

`[types/index.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/types/index.ts)` and `[schema.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/state/schema.ts)` define:

- acute affect
- chronic affect
- relationship traits

This is a meaningful foundation for persistent emotion rather than one-turn sentiment styling.

### 3. Response planning is already separated from final generation

`[responsePlanner.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/responsePlanner.ts)` and `[finalResponse.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/generation/finalResponse.ts)` prevent the final answer from being only a raw direct model response.

That separation is aligned with the project's concept.

## Major Gaps

### 1. No explicit perception layer

The system has no explicit structure for:

- what the user appears to feel
- what kind of emotional act the user is performing
- whether the emotion is directed at the AI, the self, or an outside situation

`[emotionInterpreter.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/emotionInterpreter.ts)` jumps directly from conversation input to assistant-state deltas.

As a result, the model can blur:

- user sadness and AI care
- user anger and AI defensiveness or repair
- user gratitude and AI trust

### 2. No explicit appraisal layer

`[CONCEPT.md](/Users/david/projects/emotional_ai/CONCEPT.md)` identifies appraisal as the bridge between perception and internal state.

The current implementation has no explicit representation for appraisal questions like:

- Is the user attacking the AI or seeking support?
- Is this interaction increasing trust or threatening it?
- Should the AI become more caring, cautious, firm, or repair-oriented?

Without an appraisal layer, the interpreter has to compress all of that into generic affect deltas.

### 3. The state schema does not cleanly distinguish user emotion from AI emotion

`[types/index.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/types/index.ts)` stores:

- `acuteAffect`
- `chronicAffect`
- `relationship`
- `causeTags`

It does not store a separate model of:

- perceived user emotion
- appraised interaction meaning
- AI-specific reaction orientation

This makes it easy for the system to treat conversation sentiment as if it were the AI's own emotional state.

### 4. Fallback behavior is sentiment-like

The fallback path in `[emotionInterpreter.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/emotionInterpreter.ts)` uses positive and negative word matching and then maps that directly into affect and relationship changes.

That is a useful safety fallback, but conceptually it behaves much more like sentiment detection than assistant-side emotional appraisal.

### 5. Response planning depends on underspecified state

`[responsePlanner.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/interpreters/responsePlanner.ts)` produces reasonable high-level outputs, but it depends on a state that may already contain the wrong abstraction.

If the state mostly reflects conversation positivity or negativity, the response planner inherits that ambiguity.

### 6. Memory is event summarization, not emotional meaning retrieval

`[retrieval.ts](/Users/david/projects/emotional_ai/packages/emotional-ai/src/memory/retrieval.ts)` currently summarizes event timestamps, tags, and acute deltas.

That supports continuity, but it does not yet retrieve emotionally meaningful context such as:

- repeated repair attempts
- recurring vulnerability
- stable trust building
- boundary-testing patterns

## To Do

### Priority 1: Define the missing data model

- Add a concept-level schema for perceived user emotion separate from assistant emotion.
- Add a concept-level schema for appraisal output separate from both perception and final response planning.
- Define what assistant-side emotional state is supposed to represent in concrete terms, beyond raw valence/arousal.

### Priority 2: Split interpretation into perception and appraisal

- Change the interpretation pass so it no longer jumps directly from conversation text to assistant state deltas.
- Introduce an intermediate step that answers what the interaction means for the AI and the relationship.
- Ensure the system can distinguish user distress from user hostility, and distinguish both from the AI's resulting reaction.

### Priority 3: Strengthen relationship semantics

- Clarify which relationship variables are core for v1 and which are future concepts.
- Define how trust, familiarity, and tension differ from momentary affect.
- Decide whether concepts like safety, openness, or repair pressure should remain implicit or become explicit state.

### Priority 4: Redesign fallback behavior

- Replace direct positive/negative word mapping with fallback logic that approximates appraisal rather than pure sentiment.
- Make fallback rules sensitive to interaction type, such as complaint, appreciation, vulnerability, or direct attack.

### Priority 5: Make response planning consume the right abstractions

- Ensure response planning receives signals derived from assistant-side appraisal, not just generic affect values.
- Clarify which parts of behavior should be driven by relationship state versus acute emotional state.

### Priority 6: Improve tests around conceptual separation

- Add tests showing that user sadness does not automatically imply negative assistant state.
- Add tests showing that user anger toward the AI can increase repair pressure without collapsing into simple sentiment mirroring.
- Add tests showing that supportive or appreciative interactions strengthen relationship variables distinctly from one-turn mood.

## Suggested Evaluation Questions

When reviewing future changes, ask:

- Does this feature describe what the user feels, or what the AI feels after appraisal?
- Does the implementation distinguish emotional perception from emotional reaction?
- Can the resulting AI state be explained as the AI's own stance toward the interaction?
- Does response behavior follow from assistant state, or is it just a restatement of detected sentiment?

## Unknowns

These questions are not resolved by the current codebase:

- whether assistant-side emotion should stay minimal and be represented only in affect coordinates plus relationship traits
- whether the project wants explicit named emotional stances such as care, caution, firmness, or repair orientation
- how much of appraisal should be persisted versus used transiently inside a single turn

## Next Documentation Candidates

- `spec/project-summary.md` for the repository's current runtime shape
- `spec/subsystem/emotional-orchestration.md` for the library pipeline
- `spec/workflow/chat-flow.md` for the end-to-end `chat()` path
