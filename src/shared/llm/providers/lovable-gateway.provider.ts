import {
  OpenAiCompatibleProvider,
  type OpenAiCompatibleProviderConfig,
} from "./openai-compatible.provider";

type ProviderDeps = Pick<OpenAiCompatibleProviderConfig, "getApiKey" | "fetchFn">;

/** Lovable AI Gateway: vários fornecedores de modelo atrás de uma chave, cobrado em créditos. */
export function createLovableGatewayProvider(deps: ProviderDeps) {
  return new OpenAiCompatibleProvider({
    providerName: "lovable",
    endpoint: "https://ai.gateway.lovable.dev/v1/chat/completions",
    ...deps,
  });
}
