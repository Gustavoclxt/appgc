import {
  OpenAiCompatibleProvider,
  type OpenAiCompatibleProviderConfig,
} from "./openai-compatible.provider";

type ProviderDeps = Pick<OpenAiCompatibleProviderConfig, "getApiKey" | "fetchFn">;

/** API da OpenAI direto, com chave e fatura próprias. */
export function createOpenAiProvider(deps: ProviderDeps) {
  return new OpenAiCompatibleProvider({
    providerName: "openai",
    endpoint: "https://api.openai.com/v1/chat/completions",
    ...deps,
  });
}
