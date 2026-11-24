/**
 * Normaliza as respostas da IA nas tarefas de extração e composição.
 * A saída do modelo nunca é confiável: tudo passa por aqui antes de chegar à tela.
 */

const STATUS_EXAME = ["dentro", "abaixo", "acima", "indeterminado"] as const;
const METODOS_ANTROPOMETRIA = ["Bioimpedância", "DEXA", "Dobras cutâneas", "Estimativa", "Outro"];
const MAX_INDICADORES = 80;

type Registro = Record<string, unknown>;

const ehRegistro = (v: unknown): v is Registro => typeof v === "object" && v !== null;
const lista = (v: unknown): Registro[] => (Array.isArray(v) ? v.filter(ehRegistro) : []);
const texto = (v: unknown) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

export function normalizarExames(resultado: unknown) {
  const bruto = ehRegistro(resultado) ? resultado["exames"] : undefined;
  return lista(bruto)
    .map((e) => {
      const status = String(e["status"] ?? "indeterminado");
      return {
        exame: String(e["exame"] ?? "").trim(),
        resultado: String(e["resultado"] ?? "").trim(),
        unidade: String(e["unidade"] ?? "").trim(),
        referencia: String(e["referencia"] ?? "").trim(),
        data: String(e["data"] ?? "").trim(),
        status: (STATUS_EXAME as readonly string[]).includes(status)
          ? (status as (typeof STATUS_EXAME)[number])
          : ("indeterminado" as const),
      };
    })
    .filter((e) => e.exame !== "");
}

export function normalizarAntropometria(resultado: unknown) {
  const r = ehRegistro(resultado) ? resultado : {};
  const numero = (v: unknown) => {
    const x = texto(v)
      .replace(/[^\d.,]/g, "")
      .replace(".", ",");
    return /^\d+(,\d+)?$/.test(x) ? x : "";
  };
  const metodo = texto(r["metodo"]);
  const data = texto(r["data"]);
  return {
    altura: numero(r["altura"]),
    peso: numero(r["peso"]),
    percentualGordura: numero(r["percentualGordura"]),
    metodo: METODOS_ANTROPOMETRIA.includes(metodo) ? metodo : "",
    data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : "",
    indicadores: lista(r["indicadores"])
      .map((i) => ({
        nome: texto(i["nome"]),
        valor: texto(i["valor"]),
        unidade: texto(i["unidade"]),
        data: texto(i["data"]),
      }))
      .filter((i) => i.nome && i.valor)
      .slice(0, MAX_INDICADORES),
  };
}

export interface ItemDiario {
  refeicao: string;
  alimento: string;
  quantidade: string;
}

/** Lista numerada enviada ao modelo; a ordem é o que casa cada resposta com seu alimento. */
export function listarAlimentosParaComposicao(itens: ItemDiario[]) {
  return itens
    .map(
      (i, n) =>
        `${n + 1}. ${i.alimento} | quantidade: ${i.quantidade || "não informada"} | refeição: ${i.refeicao}`,
    )
    .join("\n");
}

export function normalizarComposicao<T extends ItemDiario>(itens: T[], resultado: unknown) {
  const brutos =
    ehRegistro(resultado) && Array.isArray(resultado["itens"]) ? resultado["itens"] : [];
  const numero = (v: unknown) => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return itens.map((item, n) => {
    const r: Registro = ehRegistro(brutos[n]) ? brutos[n] : {};
    return {
      ...item,
      kcal: numero(r["kcal"]),
      carboidratos: numero(r["carboidratos"]),
      proteinas: numero(r["proteinas"]),
      lipidios: numero(r["lipidios"]),
      fonte: typeof r["fonte"] === "string" ? r["fonte"].trim() : "",
    };
  });
}
