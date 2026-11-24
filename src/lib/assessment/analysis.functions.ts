import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { LlmTask } from "@/shared/llm/domain/llm-task";
import { normalizarAnalise } from "./analysis-result";
import { comCacheDeComposicao } from "./diet-composition";
import {
  SISTEMA_ANALISE,
  SISTEMA_ANTROPOMETRIA,
  SISTEMA_COMPOSICAO,
  SISTEMA_EXAMES,
  promptDocumento,
} from "./analysis.prompts";
import {
  listarAlimentosParaComposicao,
  normalizarAntropometria,
  normalizarComposicao,
  normalizarExames,
} from "./extraction-result";

/**
 * Funções de servidor das tarefas de IA. Cada uma só valida a entrada, chama o
 * gateway informando a tarefa (é ela que decide o modelo) e normaliza a saída.
 */

const analiseInput = z.object({ resumo: z.string().min(10).max(40000) });
const documentoInput = z.object({ textoPdf: z.string().min(10).max(60000) });
const composicaoInput = z.object({
  itens: z
    .array(
      z.object({
        refeicao: z.string().max(200),
        alimento: z.string().max(300),
        quantidade: z.string().max(200),
      }),
    )
    .min(1)
    .max(150),
});

/** Import dinâmico: mantém o gateway (e a chave do provedor) fora do bundle do navegador. */
async function completarJson(task: LlmTask, systemPrompt: string, userPrompt: string) {
  const { resolveLlmGateway } = await import("@/shared/llm/llm.server");
  return resolveLlmGateway().completeJson({ task, systemPrompt, userPrompt });
}

export const analisarAvaliacao = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => analiseInput.parse(data))
  .handler(async ({ data }) => {
    const resultado = await completarJson("clinical-analysis", SISTEMA_ANALISE, data.resumo);
    return normalizarAnalise(resultado as Record<string, unknown>);
  });

export const extrairExames = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => documentoInput.parse(data))
  .handler(async ({ data }) => {
    const resultado = await completarJson(
      "exam-extraction",
      SISTEMA_EXAMES,
      promptDocumento("Texto do laudo", data.textoPdf),
    );
    return normalizarExames(resultado);
  });

export const extrairAntropometria = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => documentoInput.parse(data))
  .handler(async ({ data }) => {
    const resultado = await completarJson(
      "anthropometry-extraction",
      SISTEMA_ANTROPOMETRIA,
      promptDocumento("Texto do relatório", data.textoPdf),
    );
    return normalizarAntropometria(resultado);
  });

export const calcularComposicaoDiario = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => composicaoInput.parse(data))
  .handler(async ({ data }) => {
    const { cacheComposicaoServidor } = await import("./diet-composition-cache.server");
    // Só os alimentos ainda não calculados por ninguém chegam ao modelo.
    const calcular = comCacheDeComposicao(cacheComposicaoServidor, async (pendentes) => {
      const resultado = await completarJson(
        "diet-composition",
        SISTEMA_COMPOSICAO,
        `Alimentos:\n${listarAlimentosParaComposicao(pendentes)}`,
      );
      return normalizarComposicao(pendentes, resultado);
    });
    return calcular(data.itens);
  });
