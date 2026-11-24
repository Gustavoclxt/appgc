import { ConsoleLlmCallLogger } from "./console-llm-call.logger";
import { LlmGateway } from "./llm.gateway";
import {
  MODEL_ROUTES_BY_PROVIDER,
  resolveLlmProviderName,
  type LlmProviderName,
} from "./llm-model.config";
import type { LlmProvider } from "./providers/llm-provider.interface";
import { createLovableGatewayProvider } from "./providers/lovable-gateway.provider";
import { createOpenAiProvider } from "./providers/openai.provider";

/**
 * Raiz de composição, só no servidor: é aqui que os segredos são lidos.
 *
 * Segredos:
 *   - LLM_PROVIDER: "lovable" (padrão) ou "openai".
 *   - LOVABLE_API_KEY: chave do gateway da Lovable.
 *   - OPENAI_API_KEY: chave da OpenAI, usada só quando LLM_PROVIDER=openai.
 *
 * Trocar de provedor é mudar o segredo LLM_PROVIDER; nenhum código muda.
 */
const PROVIDER_FACTORIES: Record<LlmProviderName, () => LlmProvider> = {
  lovable: () => createLovableGatewayProvider({ getApiKey: () => process.env["LOVABLE_API_KEY"] }),
  openai: () => createOpenAiProvider({ getApiKey: () => process.env["OPENAI_API_KEY"] }),
};

const logger = new ConsoleLlmCallLogger();

/** Resolvido a cada chamada, para valer o segredo vigente no momento da requisição. */
export function resolveLlmGateway(): LlmGateway {
  const providerName = resolveLlmProviderName(process.env["LLM_PROVIDER"]);
  return new LlmGateway({
    provider: PROVIDER_FACTORIES[providerName](),
    routes: MODEL_ROUTES_BY_PROVIDER[providerName],
    logger,
  });
}
