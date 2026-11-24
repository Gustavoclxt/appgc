/**
 * Erros da camada de LLM. `message` é o texto em português exibido ao usuário;
 * `retryable` indica se vale tentar o próximo modelo da rota.
 */
export abstract class LlmError extends Error {
  abstract readonly code: string;
  abstract readonly retryable: boolean;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class LlmUnavailableError extends LlmError {
  readonly code = "llm_unavailable";
  readonly retryable = false;

  constructor() {
    super("Serviço de análise indisponível no momento.");
  }
}

export class LlmRateLimitError extends LlmError {
  readonly code = "llm_rate_limited";
  readonly retryable = true;

  constructor() {
    super("Limite de uso da análise atingido. Tente novamente em instantes.");
  }
}

export class LlmCreditsExhaustedError extends LlmError {
  readonly code = "llm_credits_exhausted";
  readonly retryable = false;

  constructor() {
    super("Créditos de IA esgotados no espaço de trabalho.");
  }
}

/** Inclui modelo recusado ou desconhecido (4xx): o próximo modelo da rota pode atender. */
export class LlmProviderError extends LlmError {
  readonly code = "llm_provider_error";
  readonly retryable = true;

  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`Falha na análise (${status}): ${detail.slice(0, 200)}`);
  }
}

export class LlmInvalidOutputError extends LlmError {
  readonly code = "llm_invalid_output";
  readonly retryable = true;

  constructor() {
    super("Resposta da análise em formato inesperado.");
  }
}
