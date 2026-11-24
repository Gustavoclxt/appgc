import {
  LlmCreditsExhaustedError,
  LlmProviderError,
  LlmRateLimitError,
  LlmUnavailableError,
} from "../domain/llm.errors";
import type { LlmProvider, LlmRequest, LlmResponse } from "./llm-provider.interface";

interface ChatCompletionBody {
  model?: string;
  choices?: { message?: { content?: string } }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    prompt_tokens_details?: { cached_tokens?: number };
  };
}

export interface OpenAiCompatibleProviderConfig {
  providerName: string;
  /** URL completa do endpoint de chat completions. */
  endpoint: string;
  /** Lida a cada chamada: a chave só existe no servidor. */
  getApiKey: () => string | undefined;
  fetchFn?: typeof fetch;
}

/**
 * Cliente do protocolo de chat completions da OpenAI. Serve a qualquer provedor
 * que fale esse protocolo: muda só o endpoint e a chave.
 */
export class OpenAiCompatibleProvider implements LlmProvider {
  readonly providerName: string;

  constructor(private readonly config: OpenAiCompatibleProviderConfig) {
    this.providerName = config.providerName;
  }

  async complete(request: LlmRequest): Promise<LlmResponse> {
    const apiKey = this.config.getApiKey();
    if (!apiKey) throw new LlmUnavailableError();

    const fetchFn = this.config.fetchFn ?? fetch;
    const response = await fetchFn(this.config.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: request.model,
        reasoning_effort: "low",
        messages: request.messages,
        ...(request.jsonOutput ? { response_format: { type: "json_object" } } : {}),
      }),
    });

    if (!response.ok) throw await toLlmError(response);

    const body = (await response.json()) as ChatCompletionBody;
    return {
      content: body.choices?.[0]?.message?.content ?? "",
      model: body.model ?? request.model,
      tokensIn: body.usage?.prompt_tokens ?? 0,
      tokensOut: body.usage?.completion_tokens ?? 0,
      cachedTokensIn: body.usage?.prompt_tokens_details?.cached_tokens ?? 0,
    };
  }
}

async function toLlmError(response: Response) {
  const detail = await response.text();
  // A OpenAI avisa saldo esgotado com 429 + "insufficient_quota"; o gateway da Lovable, com 402.
  if (response.status === 402 || detail.includes("insufficient_quota")) {
    return new LlmCreditsExhaustedError();
  }
  if (response.status === 429) return new LlmRateLimitError();
  return new LlmProviderError(response.status, detail);
}
