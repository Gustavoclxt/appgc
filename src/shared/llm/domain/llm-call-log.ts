import type { LlmTask } from "./llm-task";

export interface LlmCallLog {
  task: LlmTask;
  provider: string;
  model: string;
  status: "ok" | "error";
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  /** Tokens de entrada servidos do cache de prompt do provedor. */
  cachedTokensIn: number;
  /** Posição do modelo na rota: 0 = principal, 1+ = reserva. */
  attempt: number;
  errorCode?: string;
}

/** Porta de registro de consumo. Trocar o destino (console, banco) não toca no gateway. */
export interface LlmCallLogger {
  record(log: LlmCallLog): void;
}
