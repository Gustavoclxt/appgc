import type { Refeicao } from "./types";

// Locais disponíveis para cada refeição do recordatório (e do dia atípico).
// Fica aqui para que a tela, o relatório e o PDF usem exatamente as mesmas opções.
export const LOCAIS_REFEICAO = [
  "Casa",
  "Trabalho",
  "Restaurante",
  "Escola",
  "Lanchonete",
  "Pizzaria",
  "Hamburgueria",

  "Padaria",
  "Cafeteria",
  "Fast-food",
  "Em deslocamento",
  "Casa de familiares/amigos",
  "Academia",
  "Hotel",
] as const;

// Algarismo romano exibido à esquerda do título de cada refeição (I., II., III. ...),
// derivado da posição da refeição na lista — adicionar ou remover refeições renumera automaticamente.
export function numeralRomano(n: number): string {
  const tabela: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let resto = Math.max(0, Math.floor(n));
  let resultado = "";
  for (const [valor, simbolo] of tabela) {
    while (resto >= valor) {
      resultado += simbolo;
      resto -= valor;
    }
  }
  return resultado;
}

export function opcoesDeLocal(valorAtual: string): { value: string; label: string }[] {
  const opcoes: { value: string; label: string }[] = LOCAIS_REFEICAO.map((local) => ({ value: local, label: local }));
  // Um valor que não esteja na lista (ex.: copiado de outra avaliação) precisa continuar visível.
  if (valorAtual && !opcoes.some((o) => o.value === valorAtual)) opcoes.push({ value: valorAtual, label: valorAtual });
  return opcoes;
}

export interface RefeicaoRelatorio {
  id: string;
  refeicao: string;
  horario: string;
  local: string;
  alimentos: string[];
}

export function diarioParaRelatorio(refeicoes: Refeicao[]): RefeicaoRelatorio[] {
  return refeicoes
    .map((refeicao) => ({
      id: refeicao.id,
      refeicao: refeicao.refeicao || "Refeição",
      horario: refeicao.horario,
      local: refeicao.local,
      alimentos: refeicao.alimentos
        .filter((item) => item.alimento || item.quantidade)
        .map((item) =>
          [item.alimento || "Alimento não informado", item.quantidade].filter(Boolean).join(" — "),
        ),
    }))
    .filter((refeicao) => refeicao.horario || refeicao.local || refeicao.alimentos.length > 0);
}
// Menu "Copiar refeição": lista as refeições de origem, identificadas pelo algarismo romano exibido na tela.
// No R24h as origens são as demais refeições do próprio recordatório (a de destino fica de fora);
// no dia atípico as origens são as refeições do R24h.
export function opcoesCopiarRefeicao(origens: Refeicao[], destinoId: string): { value: string; label: string }[] {
  return origens.flatMap((r, i) =>
    r.id === destinoId
      ? []
      : [{ value: r.id, label: `${numeralRomano(i + 1)}. ${r.refeicao.trim() || "Refeição sem nome"}` }],
  );
}

// Substitui os alimentos da refeição de destino por uma cópia (com novos ids) dos alimentos da origem.
// Nome, horário e local do destino são preservados; as demais refeições e a lista de origem não mudam.
// `origens` é a lista onde a origem é procurada: o próprio registro (padrão) ou o R24h, no dia atípico.
export function copiarRefeicao(
  refeicoes: Refeicao[],
  destinoId: string,
  origemId: string,
  novoId: () => string,
  origens: Refeicao[] = refeicoes,
): Refeicao[] {
  const origem = origens.find((r) => r.id === origemId);
  if (!origem || origemId === destinoId) return refeicoes;
  return refeicoes.map((r) =>
    r.id === destinoId
      ? { ...r, alimentos: origem.alimentos.map((al) => ({ id: novoId(), alimento: al.alimento, quantidade: al.quantidade })) }
      : r,
  );
}
