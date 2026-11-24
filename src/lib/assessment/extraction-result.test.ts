import { describe, expect, it } from "vitest";
import {
  listarAlimentosParaComposicao,
  normalizarAntropometria,
  normalizarComposicao,
  normalizarExames,
} from "./extraction-result";

describe("normalizarExames", () => {
  it("limpa os campos, corrige status inválido e descarta linha sem nome", () => {
    const exames = normalizarExames({
      exames: [
        {
          exame: " Glicose ",
          resultado: 92,
          unidade: "mg/dL",
          referencia: "70 a 99",
          status: "dentro",
        },
        { exame: "TSH", resultado: "5,1", status: "elevado" },
        { exame: "  ", resultado: "1" },
        "lixo",
      ],
    });

    expect(exames).toEqual([
      {
        exame: "Glicose",
        resultado: "92",
        unidade: "mg/dL",
        referencia: "70 a 99",
        data: "",
        status: "dentro",
      },
      {
        exame: "TSH",
        resultado: "5,1",
        unidade: "",
        referencia: "",
        data: "",
        status: "indeterminado",
      },
    ]);
  });

  it("devolve lista vazia quando a resposta não traz exames", () => {
    expect(normalizarExames({})).toEqual([]);
    expect(normalizarExames(null)).toEqual([]);
    expect(normalizarExames({ exames: "nenhum" })).toEqual([]);
  });
});

describe("normalizarAntropometria", () => {
  it("padroniza números com vírgula e valida método e data", () => {
    const r = normalizarAntropometria({
      altura: "1.75 m",
      peso: 78.4,
      percentualGordura: "18,2%",
      metodo: "DEXA",
      data: "2026-11-03",
      indicadores: [
        { nome: "Cintura", valor: "82", unidade: "cm", data: "2026-11-03" },
        { nome: "", valor: "10" },
        { nome: "Tríceps", valor: "" },
      ],
    });

    expect(r).toEqual({
      altura: "1,75",
      peso: "78,4",
      percentualGordura: "18,2",
      metodo: "DEXA",
      data: "2026-11-03",
      indicadores: [{ nome: "Cintura", valor: "82", unidade: "cm", data: "2026-11-03" }],
    });
  });

  it("esvazia o que não é confiável e limita a 80 indicadores", () => {
    const r = normalizarAntropometria({
      altura: "alto",
      metodo: "Balança",
      data: "03/11/2026",
      indicadores: Array.from({ length: 120 }, (_, n) => ({ nome: `I${n}`, valor: "1" })),
    });

    expect(r).toMatchObject({ altura: "", peso: "", metodo: "", data: "" });
    expect(r.indicadores).toHaveLength(80);
  });
});

describe("composição do recordatório", () => {
  const itens = [
    { refeicao: "Almoço", alimento: "Arroz", quantidade: "100 g" },
    { refeicao: "Almoço", alimento: "Feijão", quantidade: "" },
  ];

  it("numera os alimentos na ordem recebida", () => {
    expect(listarAlimentosParaComposicao(itens)).toBe(
      "1. Arroz | quantidade: 100 g | refeição: Almoço\n2. Feijão | quantidade: não informada | refeição: Almoço",
    );
  });

  it("casa cada resposta com seu alimento pela posição e zera valores inválidos", () => {
    const r = normalizarComposicao(itens, {
      itens: [{ kcal: 128, carboidratos: "28,1", proteinas: -2, lipidios: "x", fonte: " TACO " }],
    });

    expect(r).toEqual([
      { ...itens[0], kcal: 128, carboidratos: 28.1, proteinas: 0, lipidios: 0, fonte: "TACO" },
      { ...itens[1], kcal: 0, carboidratos: 0, proteinas: 0, lipidios: 0, fonte: "" },
    ]);
  });
});
