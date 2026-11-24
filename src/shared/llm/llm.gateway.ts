import type { LlmCallLogger } from "./domain/llm-call-log";
import type { LlmTask } from "./domain/llm-task";
import { LlmError, LlmUnavailableError } from "./domain/llm.errors";
import type { ModelRoutes } from "./llm-model.config";
import type { LlmProvider } from "./providers/llm-provider.interface";
import { parseJsonObject } from "./structured-output.parser";

export interface CompleteJsonInput {
  task: LlmTask;
  systemPrompt: string;
  userPrompt: string;
}

export interface LlmGatewayDeps {
  provider: LlmProvider;
  routes: ModelRoutes;
  logger: LlmCallLogger;
  now?: () => number;
}

/**
 * Fachada única para chamadas de LLM. Nenhum módulo fala com provedor direto:
 * passar por aqui garante o modelo certo por tarefa, a reserva em caso de falha
 * e o registro de consumo.
 *
 * Fluxo:
 *   1. Resolve a rota de modelos da tarefa.
 *   2. Chama o principal; em erro recuperável (limite, falha do provedor, modelo recusado, rede, JSON inválido),
 *      tenta o próximo da rota.
 *   3. Registra cada tentativa (provedor, modelo, tokens, cache, latência, status).
 *
 * O prompt de sistema vai sempre primeiro e sem variação, para o cache de
 * prefixo do provedor valer entre chamadas da mesma tarefa.
 */
export class LlmGateway {
  constructor(private readonly deps: LlmGatewayDeps) {}

  async completeJson(input: CompleteJsonInput): Promise<unknown> {
    const route = this.deps.routes[input.task];
    let lastError: unknown = new LlmUnavailableError();

    for (const [attempt, model] of route.entries()) {
      try {
        return await this.callModel(input, model, attempt);
      } catch (error) {
        lastError = error;
        if (!isRetryable(error)) break;
      }
    }

    throw lastError;
  }

  private async callModel(
    input: CompleteJsonInput,
    model: string,
    attempt: number,
  ): Promise<unknown> {
    const now = this.deps.now ?? Date.now;
    const startedAt = now();
    const usage = { tokensIn: 0, tokensOut: 0, cachedTokensIn: 0 };

    try {
      const response = await this.deps.provider.complete({
        model,
        jsonOutput: true,
        messages: [
          { role: "system", content: input.systemPrompt },
          { role: "user", content: input.userPrompt },
        ],
      });
      usage.tokensIn = response.tokensIn;
      usage.tokensOut = response.tokensOut;
      usage.cachedTokensIn = response.cachedTokensIn;

      const parsed = parseJsonObject(response.content);
      this.deps.logger.record({
        task: input.task,
        provider: this.deps.provider.providerName,
        model,
        status: "ok",
        latencyMs: now() - startedAt,
        attempt,
        ...usage,
      });
      return parsed;
    } catch (error) {
      this.deps.logger.record({
        task: input.task,
        provider: this.deps.provider.providerName,
        model,
        status: "error",
        latencyMs: now() - startedAt,
        attempt,
        ...usage,
        errorCode: error instanceof LlmError ? error.code : "network_error",
      });
      throw error;
    }
  }
}

/** Erro fora do catálogo é falha de rede/transporte: vale tentar outro modelo. */
function isRetryable(error: unknown): boolean {
  return error instanceof LlmError ? error.retryable : true;
}
