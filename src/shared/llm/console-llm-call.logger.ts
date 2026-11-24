import type { LlmCallLog, LlmCallLogger } from "./domain/llm-call-log";

/** Uma linha JSON por chamada, para somar custo por tarefa nos logs do servidor. */
export class ConsoleLlmCallLogger implements LlmCallLogger {
  record(log: LlmCallLog): void {
    const line = JSON.stringify({ event: "llm_call", ...log });
    if (log.status === "ok") console.info(line);
    else console.warn(line);
  }
}
