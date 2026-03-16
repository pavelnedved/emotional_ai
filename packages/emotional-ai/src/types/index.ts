export type Role = "system" | "user" | "assistant";

export type ChatMessage = {
  role: Role;
  content: string;
};

export type Mode = "passive" | "active";

export type Affect2D = {
  valence: number;
  arousal: number;
  updatedAt: string;
};

export type RelationshipTraits = {
  trust: number;
  familiarity: number;
  tension: number;
  updatedAt: string;
};

export type UserEmotionalState = {
  userId: string;
  acuteAffect: Affect2D;
  chronicAffect: Affect2D;
  relationship: RelationshipTraits;
  causeTags: string[];
  lastInteractionAt: string;
};

export type EmotionalEvent = {
  id: string;
  userId: string;
  timestamp: string;
  sourceMessage: string;
  acuteDelta: {
    valence: number;
    arousal: number;
  };
  chronicDelta?: {
    valence: number;
    arousal: number;
  };
  relationshipDelta?: Partial<Pick<RelationshipTraits, "trust" | "familiarity" | "tension">>;
  causeTags: string[];
  confidence: number;
  rationale?: string;
};

export type EmotionalInterpretation = {
  acuteDelta: {
    valence: number;
    arousal: number;
  };
  chronicDelta?: {
    valence: number;
    arousal: number;
  };
  relationshipDelta?: Partial<Pick<RelationshipTraits, "trust" | "familiarity" | "tension">>;
  causeTags: string[];
  confidence: number;
  rationale?: string;
};

export type PerceivedEmotionTarget = "assistant" | "self" | "external" | "unclear";

export type InteractionType =
  | "complaint"
  | "appreciation"
  | "vulnerability"
  | "request"
  | "boundary_test"
  | "hostility"
  | "neutral";

export type AssistantOrientation =
  | "care"
  | "repair"
  | "caution"
  | "warmth"
  | "firmness"
  | "neutral";

export type RelationshipSignal = "strain" | "support" | "reinforcement" | "risk" | "neutral";

export type PerceivedUserEmotion = {
  primaryEmotion: string;
  interactionType: InteractionType;
  target: PerceivedEmotionTarget;
  intensity: number;
  confidence: number;
  signals: string[];
  rationale?: string;
};

export type InteractionAppraisal = {
  assistantOrientation: AssistantOrientation;
  relationshipSignal: RelationshipSignal;
  attentionalDemand: number;
  responseIntent: "support" | "repair" | "answer" | "boundary" | "steady_presence";
  confidence: number;
  rationale?: string;
};

export type ResponsePlan = {
  priority: string;
  stance: string;
  toneGuidance: string;
  memoryFocus: string[];
  replyStrategy: string;
};

export type ModelGenerateInput = {
  system?: string;
  messages: ChatMessage[];
  responseFormat?: "json" | "text";
};

export type ModelGenerateResult = {
  text: string;
};

export type ModelAdapter = {
  generate(input: ModelGenerateInput): Promise<ModelGenerateResult>;
};

export type FetchLike = typeof fetch;

export type OpenAICompatibleAdapterOptions = {
  apiKey: string;
  model: string;
  baseUrl?: string;
  fetch?: FetchLike;
};

export type ClaudeAdapterOptions = {
  apiKey: string;
  model: string;
  baseUrl?: string;
  anthropicVersion?: string;
  fetch?: FetchLike;
};

export type StorageAdapter = {
  getState(userId: string): Promise<UserEmotionalState | null>;
  saveState(userId: string, state: UserEmotionalState): Promise<void>;
  resetState(userId: string): Promise<void>;
  appendEvent(userId: string, event: EmotionalEvent): Promise<void>;
  getRelevantEvents(userId: string, limit: number): Promise<EmotionalEvent[]>;
};

export type EmotionalDebugTrace = {
  previousState: UserEmotionalState;
  decayedState: UserEmotionalState;
  perception: PerceivedUserEmotion;
  appraisal: InteractionAppraisal;
  interpretation: EmotionalInterpretation;
  nextState: UserEmotionalState;
  events: EmotionalEvent[];
  responsePlan: ResponsePlan;
};

export type ChatInput = {
  userId: string;
  messages: ChatMessage[];
  mode?: Mode;
  debug?: boolean;
};

export type ChatResult = {
  message: ChatMessage;
  state: UserEmotionalState;
  debug?: EmotionalDebugTrace;
};

export type CreateEmotionalAIOptions = {
  model: ModelAdapter;
  storage: StorageAdapter;
  now?: () => Date;
};

export type EmotionalAI = {
  chat(input: ChatInput): Promise<ChatResult>;
  getState(userId: string): Promise<UserEmotionalState | null>;
  resetState(userId: string): Promise<void>;
};
