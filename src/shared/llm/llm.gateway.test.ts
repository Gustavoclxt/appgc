import { describe, expect, it } from "vitest";
import type { LlmCallLog } from "./domain/llm-call-log";
import {
  LlmCreditsExhaustedError,
  LlmInvalidOutputError,
  LlmProviderError,
  LlmRateLimitError,
} from "./domain/llm.errors";
import { LlmGateway } from "./llm.gateway";
import { LLM_MODELS, MODEL_ROUTES_BY_PROVIDER } from "./llm-model.config";

const MODELS = LLM_MODELS.lovable;
import type { LlmProvider, LlmRequest, LlmResponse } from "./providers/llm-provider.interface";

type Reply = string | Error;

function setup(replies: Reply[]) {
  const requests: LlmRequest[] = [];
  const logs: LlmCallLog[] = [];
  const provider: LlmProvider = {
    providerName: "fake",
    async complete(request): Promise<LlmResponse> {
      requests.push(request);
      const reply = replies[requests.length - 1];
      if (reply === undefined) throw new Error("sem resposta programada");
      if (reply instanceof Error) throw reply;
      return {
        content: reply,
        model: request.model,
        tokensIn: 100,
        tokensOut: 20,
        cachedTokensIn: 60,
      };
    },
  };
  const gateway = new LlmGateway({
    provider,
    routes: MODEL_ROUTES_BY_PROVIDER.lovable,
    logger: { record: (log) => logs.push(log) },
    now: () => 0,
  });
  return { gateway, requests, logs };
}

const input = { systemPrompt: "sistema", userPrompt: "usuário" };

describe("LlmGateway", () => {
  it("usa o modelo leve nas tarefas simples e o intermediário na análise clínica", async () => {
    const { gateway, requests } = setup(['{"a":1}', '{"a":1}', '{"a":1}', '{"a":1}']);

    await gateway.completeJson({ task: "exam-extraction", ...input });
    await gateway.completeJson({ task: "anthropometry-extraction", ...input });
    await gateway.completeJson({ task: "diet-composition", ...input });
    await gateway.completeJson({ task: "clinical-analysis", ...input });

    expect(requests.map((r) => r.model)).toEqual([
      MODELS.light,
      MODELS.light,
      MODELS.light,
      MODELS.standard,
    ]);
  });

  it("envia o prompt de sistema primeiro e pede JSON", async () => {
    const { gateway, requests } = setup(['{"ok":true}']);

    const result = await gateway.completeJson({ task: "exam-extraction", ...input });

    expect(result).toEqual({ ok: true });
    expect(requests[0]).toEqual({
      model: MODELS.light,
      jsonOutput: true,
      messages: [
        { role: "system", content: "sistema" },
        { role: "user", content: "usuário" },
      ],
    });
  });

  it("cai para o modelo reserva quando o principal estoura o limite", async () => {
    const { gateway, requests, logs } = setup([new LlmRateLimitError(), '{"ok":true}']);

    const result = await gateway.completeJson({ task: "diet-composition", ...input });

    expect(result).toEqual({ ok: true });
    expect(requests.map((r) => r.model)).toEqual([MODELS.light, MODELS.lightBackup]);
    expect(logs.map((l) => [l.attempt, l.status, l.errorCode])).toEqual([
      [0, "error", "llm_rate_limited"],
      [1, "ok", undefined],
    ]);
  });

  it("cai para o reserva em falha de rede e em JSON inválido", async () => {
    const rede = setup([new TypeError("fetch failed"), '{"ok":1}']);
    await expect(rede.gateway.completeJson({ task: "exam-extraction", ...input })).resolves.toEqual(
      {
        ok: 1,
      },
    );
    expect(rede.logs[0]?.errorCode).toBe("network_error");

    const invalido = setup(["não é json", '{"ok":2}']);
    await expect(
      invalido.gateway.completeJson({ task: "exam-extraction", ...input }),
    ).resolves.toEqual({ ok: 2 });
    expect(invalido.logs[0]?.errorCode).toBe("llm_invalid_output");
  });

  it("não tenta outro modelo quando os créditos acabaram", async () => {
    const { gateway, requests } = setup([new LlmCreditsExhaustedError(), '{"ok":true}']);

    await expect(gateway.completeJson({ task: "exam-extraction", ...input })).rejects.toThrow(
      "Créditos de IA esgotados no espaço de trabalho.",
    );
    expect(requests).toHaveLength(1);
  });

  it("a análise clínica cai para o modelo premium quando o intermediário é recusado", async () => {
    const { gateway, requests } = setup([
      new LlmProviderError(404, "model not found"),
      '{"ok":true}',
    ]);

    await expect(gateway.completeJson({ task: "clinical-analysis", ...input })).resolves.toEqual({
      ok: true,
    });
    expect(requests.map((r) => r.model)).toEqual([MODELS.standard, MODELS.premium]);
  });

  it("devolve o último erro quando toda a rota falha", async () => {
    const { gateway } = setup([new LlmRateLimitError(), "ainda não é json"]);

    await expect(gateway.completeJson({ task: "exam-extraction", ...input })).rejects.toThrow(
      LlmInvalidOutputError,
    );
  });

  it("registra tokens, cache e latência de cada chamada", async () => {
    const { gateway, logs } = setup(['{"ok":true}']);

    await gateway.completeJson({ task: "clinical-analysis", ...input });

    expect(logs).toEqual([
      {
        task: "clinical-analysis",
        provider: "fake",
        model: MODELS.standard,
        status: "ok",
        latencyMs: 0,
        attempt: 0,
        tokensIn: 100,
        tokensOut: 20,
        cachedTokensIn: 60,
      },
    ]);
  });
});
