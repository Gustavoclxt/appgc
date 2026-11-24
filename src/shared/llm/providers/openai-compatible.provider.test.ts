import { describe, expect, it } from "vitest";
import { createLovableGatewayProvider } from "./lovable-gateway.provider";
import { createOpenAiProvider } from "./openai.provider";

const request = {
  model: "modelo-x",
  jsonOutput: true,
  messages: [{ role: "user" as const, content: "oi" }],
};

function fakeFetch(response: Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return response;
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}

function lovableWith(response: Response, apiKey: string | undefined = "chave") {
  const { fetchFn, calls } = fakeFetch(response);
  return { provider: createLovableGatewayProvider({ getApiKey: () => apiKey, fetchFn }), calls };
}

describe("OpenAiCompatibleProvider", () => {
  it("envia modelo, mensagens e formato JSON e devolve conteúdo e consumo", async () => {
    const { provider, calls } = lovableWith(
      Response.json({
        model: "modelo-x-2026",
        choices: [{ message: { content: '{"a":1}' } }],
        usage: {
          prompt_tokens: 3000,
          completion_tokens: 400,
          prompt_tokens_details: { cached_tokens: 2800 },
        },
      }),
    );

    const response = await provider.complete(request);

    expect(response).toEqual({
      content: '{"a":1}',
      model: "modelo-x-2026",
      tokensIn: 3000,
      tokensOut: 400,
      cachedTokensIn: 2800,
    });
    expect((calls[0]?.init.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer chave",
    );
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      model: "modelo-x",
      reasoning_effort: "low",
      messages: [{ role: "user", content: "oi" }],
      response_format: { type: "json_object" },
    });
  });

  it("cada provedor chama o seu endpoint com a sua chave", async () => {
    const ok = () => Response.json({ choices: [{ message: { content: "{}" } }] });

    const lovable = lovableWith(ok());
    await lovable.provider.complete(request);
    expect(lovable.provider.providerName).toBe("lovable");
    expect(lovable.calls[0]?.url).toBe("https://ai.gateway.lovable.dev/v1/chat/completions");

    const { fetchFn, calls } = fakeFetch(ok());
    const openai = createOpenAiProvider({ getApiKey: () => "sk-teste", fetchFn });
    await openai.complete(request);
    expect(openai.providerName).toBe("openai");
    expect(calls[0]?.url).toBe("https://api.openai.com/v1/chat/completions");
    expect((calls[0]?.init.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer sk-teste",
    );
  });

  it("zera o consumo quando o provedor não informa uso", async () => {
    const { provider } = lovableWith(Response.json({ choices: [{ message: { content: "{}" } }] }));

    await expect(provider.complete(request)).resolves.toMatchObject({
      model: "modelo-x",
      tokensIn: 0,
      tokensOut: 0,
      cachedTokensIn: 0,
    });
  });

  it("sem chave configurada, falha sem chamar a rede", async () => {
    const { provider, calls } = lovableWith(Response.json({}), "");

    await expect(provider.complete(request)).rejects.toThrow(
      "Serviço de análise indisponível no momento.",
    );
    expect(calls).toHaveLength(0);
  });

  it("traduz limite de uso, saldo esgotado e demais falhas nas mensagens ao usuário", async () => {
    await expect(
      lovableWith(new Response("", { status: 429 })).provider.complete(request),
    ).rejects.toMatchObject({
      message: "Limite de uso da análise atingido. Tente novamente em instantes.",
      retryable: true,
    });
    await expect(
      lovableWith(new Response("", { status: 402 })).provider.complete(request),
    ).rejects.toMatchObject({
      message: "Créditos de IA esgotados no espaço de trabalho.",
      retryable: false,
    });
    await expect(
      lovableWith(
        new Response('{"error":{"code":"insufficient_quota"}}', { status: 429 }),
      ).provider.complete(request),
    ).rejects.toMatchObject({
      message: "Créditos de IA esgotados no espaço de trabalho.",
      retryable: false,
    });
    await expect(
      lovableWith(new Response("x".repeat(500), { status: 503 })).provider.complete(request),
    ).rejects.toMatchObject({
      message: `Falha na análise (503): ${"x".repeat(200)}`,
      retryable: true,
    });
    await expect(
      lovableWith(new Response("model not found", { status: 404 })).provider.complete(request),
    ).rejects.toMatchObject({
      message: "Falha na análise (404): model not found",
      retryable: true,
    });
  });
});
