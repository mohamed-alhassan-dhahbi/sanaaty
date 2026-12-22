import type { ParsedIntent } from '../schemas/assistant-intent.schema';

export const AI_INTENT_PROVIDER = Symbol('AI_INTENT_PROVIDER');

export interface ExtractIntentInput {
  query: string;
  city?: string;
}

export interface AiIntentProvider {
  extractIntent(input: ExtractIntentInput): Promise<ParsedIntent>;
}

export type FallbackReason =
  | 'TIMEOUT'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_AI_OUTPUT'
  | 'PROVIDER_UNAVAILABLE';

export class AiProviderTimeoutError extends Error {
  constructor(message = 'AI provider request timed out') {
    super(message);
    this.name = 'AiProviderTimeoutError';
  }
}

export class AiProviderQuotaError extends Error {
  constructor(message = 'AI provider quota exceeded') {
    super(message);
    this.name = 'AiProviderQuotaError';
  }
}

export class AiProviderUnavailableError extends Error {
  constructor(message = 'AI provider unavailable') {
    super(message);
    this.name = 'AiProviderUnavailableError';
  }
}

export class AiInvalidOutputError extends Error {
  constructor(message = 'AI provider returned invalid structured output') {
    super(message);
    this.name = 'AiInvalidOutputError';
  }
}
