import type { LlmMessage } from "../domain/llm-message";

export interface LlmRequest {
  model: string;
  messages: LlmMessage[];
  /** Exige que o provedor responda um objeto JSON. */
  jsonOutput?: boolean;
}

export interface LlmResponse {
  content: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  cachedTokensIn: number;
}

export interface LlmProvider {
  readonly providerName: string;
  complete(request: LlmRequest): Promise<LlmResponse>;
}
