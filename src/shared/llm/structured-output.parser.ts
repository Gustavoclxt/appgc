import { LlmInvalidOutputError } from "./domain/llm.errors";

/**
 * Lê o objeto JSON da resposta do modelo. Tolera texto em volta do objeto
 * (cercas de código, frases de abertura), que alguns modelos ainda emitem.
 */
export function parseJsonObject(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) throw new LlmInvalidOutputError();
    try {
      return JSON.parse(match[0]);
    } catch {
      throw new LlmInvalidOutputError();
    }
  }
}
