import type { LlmTask } from "./domain/llm-task";

export const LLM_PROVIDER_NAMES = ["lovable", "openai"] as const;
export type LlmProviderName = (typeof LLM_PROVIDER_NAMES)[number];

export const DEFAULT_LLM_PROVIDER: LlmProviderName = "lovable";

/** Lê o segredo `LLM_PROVIDER`. Valor ausente ou desconhecido mantém o provedor padrão. */
export function resolveLlmProviderName(raw: string | undefined): LlmProviderName {
  const value = raw?.trim().toLowerCase();
  return LLM_PROVIDER_NAMES.find((name) => name === value) ?? DEFAULT_LLM_PROVIDER;
}

/**
 * Faixas de modelo:
 *   - light: tarefas mecânicas e de alto volume (extração, tabela de alimentos).
 *   - lightBackup: reserva das tarefas leves — outro modelo barato, não um mais caro.
 *   - standard: análise clínica — raciocínio de nível intermediário.
 *   - premium: o mais capaz e mais caro; hoje só entra como reserva.
 */
type ModelTiers = Record<"light" | "lightBackup" | "standard" | "premium", string>;

/** Cada provedor nomeia os modelos do seu jeito; as faixas são as mesmas. */
export const LLM_MODELS: Record<LlmProviderName, ModelTiers> = {
  lovable: {
    light: "google/gemini-3.1-flash-lite",
    lightBackup: "openai/gpt-6-luna",
    standard: "openai/gpt-6-sol",
    premium: "openai/gpt-6-astra",
  },
  openai: {
    light: "gpt-6-luna",
    // Na OpenAI o Luna já é o principal; a reserva sobe uma faixa.
    lightBackup: "gpt-6-sol",
    standard: "gpt-6-sol",
    premium: "gpt-6-astra",
  },
};

export type ModelRoutes = Record<LlmTask, readonly string[]>;

/**
 * Rota de modelos por tarefa, em ordem de tentativa: o primeiro é o principal,
 * os seguintes só entram se o anterior falhar com erro recuperável.
 * Para mudar o modelo de uma tarefa, mude a faixa aqui — quem chama não muda.
 */
function routesFor(models: ModelTiers): ModelRoutes {
  return {
    "clinical-analysis": [models.standard, models.premium],
    "exam-extraction": [models.light, models.lightBackup],
    "anthropometry-extraction": [models.light, models.lightBackup],
    "diet-composition": [models.light, models.lightBackup],
  };
}

export const MODEL_ROUTES_BY_PROVIDER: Record<LlmProviderName, ModelRoutes> = {
  lovable: routesFor(LLM_MODELS.lovable),
  openai: routesFor(LLM_MODELS.openai),
};
