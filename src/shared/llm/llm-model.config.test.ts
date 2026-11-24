import { describe, expect, it } from "vitest";
import { LLM_TASKS } from "./domain/llm-task";
import {
  LLM_MODELS,
  LLM_PROVIDER_NAMES,
  MODEL_ROUTES_BY_PROVIDER,
  resolveLlmProviderName,
} from "./llm-model.config";

describe("resolveLlmProviderName", () => {
  it("mantém a Lovable quando o segredo está ausente ou é desconhecido", () => {
    expect(resolveLlmProviderName(undefined)).toBe("lovable");
    expect(resolveLlmProviderName("")).toBe("lovable");
    expect(resolveLlmProviderName("azure")).toBe("lovable");
  });

  it("aceita openai sem depender de caixa ou espaços", () => {
    expect(resolveLlmProviderName("openai")).toBe("openai");
    expect(resolveLlmProviderName(" OpenAI ")).toBe("openai");
  });
});

describe("rotas de modelo", () => {
  it("toda tarefa tem principal e reserva diferentes em todo provedor", () => {
    for (const provider of LLM_PROVIDER_NAMES) {
      for (const task of LLM_TASKS) {
        const route = MODEL_ROUTES_BY_PROVIDER[provider][task];
        expect(route.length, `${provider}/${task}`).toBe(2);
        expect(new Set(route).size, `${provider}/${task}`).toBe(2);
      }
    }
  });

  it("a análise clínica usa o intermediário e só cai para o premium na falha", () => {
    for (const provider of LLM_PROVIDER_NAMES) {
      const models = LLM_MODELS[provider];
      expect(MODEL_ROUTES_BY_PROVIDER[provider]["clinical-analysis"]).toEqual([
        models.standard,
        models.premium,
      ]);
    }
  });

  it("na OpenAI direta nenhuma rota depende de modelo de outro fornecedor", () => {
    const models = Object.values(MODEL_ROUTES_BY_PROVIDER.openai).flat();
    expect(models.every((model) => model.startsWith("gpt-"))).toBe(true);
  });
});
