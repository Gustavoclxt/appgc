import { describe, expect, it } from "vitest";

import { LOCAIS_REFEICAO, copiarRefeicao, numeralRomano, opcoesCopiarRefeicao, opcoesDeLocal } from "./food-diary";

describe("locais do recordatório 24h", () => {
  it("oferece exatamente os 13 locais, na ordem solicitada", () => {
    expect([...LOCAIS_REFEICAO]).toEqual([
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
    ]);
  });

  it("não duplica o local já selecionado", () => {
    expect(opcoesDeLocal("Casa")).toHaveLength(LOCAIS_REFEICAO.length);
  });

  it("mantém visível um local que não esteja na lista", () => {
    expect(opcoesDeLocal("Churrasco de domingo")).toContainEqual({
      value: "Churrasco de domingo",
      label: "Churrasco de domingo",
    });
  });
});

describe("numeralRomano", () => {
  it("numera as refeições em algarismos romanos, em sequência", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(numeralRomano)).toEqual([
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
      "X",
    ]);
  });

  it("continua a numeração além de dez refeições", () => {
    expect(numeralRomano(11)).toBe("XI");
    expect(numeralRomano(14)).toBe("XIV");
    expect(numeralRomano(20)).toBe("XX");
  });
});

describe("copiar refeição", () => {
  const refeicoes = [
    { id: "a", refeicao: "Desjejum", horario: "07:00", local: "Casa", alimentos: [{ id: "a1", alimento: "Pão", quantidade: "2 fatias" }, { id: "a2", alimento: "Café", quantidade: "1 xícara" }] },
    { id: "b", refeicao: "Almoço", horario: "12:00", local: "Trabalho", alimentos: [{ id: "b1", alimento: "Arroz", quantidade: "4 colheres" }] },
    { id: "c", refeicao: "", horario: "20:00", local: "", alimentos: [{ id: "c1", alimento: "Sopa", quantidade: "1 prato" }] },
  ];

  it("lista as outras refeições do registro, numeradas como na tela", () => {
    expect(opcoesCopiarRefeicao(refeicoes, "b")).toEqual([
      { value: "a", label: "I. Desjejum" },
      { value: "c", label: "III. Refeição sem nome" },
    ]);
  });

  it("substitui os alimentos do destino pelos da origem, em qualquer ordem, sem alterar as demais", () => {
    let n = 0;
    const resultado = copiarRefeicao(refeicoes, "a", "c", () => `novo${++n}`);
    expect(resultado[0]).toEqual({ id: "a", refeicao: "Desjejum", horario: "07:00", local: "Casa", alimentos: [{ id: "novo1", alimento: "Sopa", quantidade: "1 prato" }] });
    expect(resultado[1]).toBe(refeicoes[1]);
    expect(resultado[2]).toBe(refeicoes[2]);

    const inverso = copiarRefeicao(refeicoes, "c", "a", () => `novo${++n}`);
    expect(inverso[2]?.alimentos.map((al) => [al.alimento, al.quantidade])).toEqual([["Pão", "2 fatias"], ["Café", "1 xícara"]]);
    expect(inverso[2]?.horario).toBe("20:00");
  });

  it("não altera nada quando a origem não existe no registro", () => {
    expect(copiarRefeicao(refeicoes, "a", "x", () => "n")).toBe(refeicoes);
  });

  it("no dia atípico, lista todas as refeições do R24h e copia delas sem alterar o R24h", () => {
    const atipico = [
      { id: "x", refeicao: "Jantar", horario: "21:00", local: "Pizzaria", alimentos: [{ id: "x1", alimento: "Pizza", quantidade: "3 fatias" }] },
      { id: "y", refeicao: "Ceia", horario: "23:00", local: "Casa", alimentos: [{ id: "y1", alimento: "Chá", quantidade: "1 xícara" }] },
    ];
    expect(opcoesCopiarRefeicao(refeicoes, "x").map((o) => o.label)).toEqual(["I. Desjejum", "II. Almoço", "III. Refeição sem nome"]);

    let n = 0;
    const resultado = copiarRefeicao(atipico, "x", "b", () => `novo${++n}`, refeicoes);
    expect(resultado[0]).toEqual({ id: "x", refeicao: "Jantar", horario: "21:00", local: "Pizzaria", alimentos: [{ id: "novo1", alimento: "Arroz", quantidade: "4 colheres" }] });
    expect(resultado[1]).toBe(atipico[1]);
    expect(refeicoes[1]?.alimentos).toEqual([{ id: "b1", alimento: "Arroz", quantidade: "4 colheres" }]);
    // uma refeição do próprio dia atípico não é origem válida
    expect(copiarRefeicao(atipico, "x", "y", () => "n", refeicoes)).toBe(atipico);
  });
});
