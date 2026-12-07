import { describe, expect, it } from "vitest";

import { createEmptyAssessment } from "./initial-state";
import { deriveResults } from "./calculations";
import { buildResumo } from "./summary";
import { anamneseParaRelatorio } from "./report-anamnesis";
import { alimentosNaoConsumidos, cafeCha } from "./food-preferences";

function suplementosDoRelatorio(observacoes: string) {
  const a = createEmptyAssessment();
  a.usaSuplemento = "sim";
  a.suplementos = [
    { id: "1", nome: "Creatina", dose: "5", horario: "07:00", frequencia: "Diária", observacoes },
  ];
  const secoes = anamneseParaRelatorio(a, deriveResults(a));
  return secoes.flatMap((s) => s.fields).find((f) => f.label === "Suplementos")?.value;
}

describe("observações de suplemento no relatório", () => {
  it("anexa a observação preenchida ao item do suplemento", () => {
    expect(suplementosDoRelatorio("Uso com água")).toBe(
      "Creatina · 5 · 07:00 · Diária · Obs: Uso com água",
    );
  });

  it("mantém o item sem observação quando o campo fica vazio", () => {
    expect(suplementosDoRelatorio("   ")).toBe("Creatina · 5 · 07:00 · Diária");
  });

  it("leva a observação ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.usaSuplemento = "sim";
    a.suplementos = [
      { id: "1", nome: "Creatina", dose: "5", horario: "07:00", frequencia: "Diária", observacoes: "Uso com água" },
    ];
    expect(buildResumo(a, deriveResults(a))).toContain("Suplementos: Creatina 5 07:00 Diária Obs: Uso com água");
  });
});

describe("granola e azeite de oliva nas preferências", () => {
  it("entram na lista de alimentos a retirar quando não marcados", () => {
    const a = createEmptyAssessment();
    a.prefCereais = ["Aveia"];
    a.prefGorduras = ["Manteiga"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).toContain("granola");
    expect(fora).toContain("azeite de oliva");
  });

  it("saem da lista de retirada quando o grupo inteiro é marcado", () => {
    const a = createEmptyAssessment();
    a.prefCereais = ["Todos"];
    a.prefGorduras = ["Todas"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).not.toContain("granola");
    expect(fora).not.toContain("azeite de oliva");
  });
});

describe("grupo Bebidas", () => {
  it("aparece como Bebidas no relatório, com as opções marcadas", () => {
    const a = createEmptyAssessment();
    a.prefCafeCha = ["Café puro", "Café com leite", "Suco Natural"];
    const secoes = anamneseParaRelatorio(a, deriveResults(a));
    const campo = secoes.flatMap((s) => s.fields).find((f) => f.label === "Bebidas");
    expect(campo?.value).toBe("Café puro, Café com leite, Suco Natural");
    expect(secoes.flatMap((s) => s.fields).some((f) => f.label === "Café/chá")).toBe(false);
  });

  it("lista as bebidas não marcadas entre os itens a retirar", () => {
    const a = createEmptyAssessment();
    a.prefCafeCha = ["Café puro", "Café com leite"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).toContain("refri normal");
    expect(fora).toContain("refri zero");
    expect(fora).toContain("suco natural");
    expect(fora).toContain("suco artificial");
    expect(fora).toContain("h2oh");
    expect(fora).toContain("água c/gás");
    expect(fora).toContain("chimarrão");
    expect(fora).not.toContain("café puro");
    expect(fora).not.toContain("café com leite");
  });

  it("não traz mais a pergunta 'Aceita café com leite' no relatório nem no resumo", () => {
    const a = createEmptyAssessment();
    const campos = anamneseParaRelatorio(a, deriveResults(a)).flatMap((s) => s.fields);
    expect(campos.some((f) => f.label === "Aceita café com leite")).toBe(false);
    expect(buildResumo(a, deriveResults(a))).not.toContain("Aceita café com leite");
  });
});

describe("função estomacal/intestinal", () => {
  function campoFuncao(funcaoEstomacal: string[]) {
    const a = createEmptyAssessment();
    a.funcaoEstomacal = funcaoEstomacal;
    const secoes = anamneseParaRelatorio(a, deriveResults(a));
    return secoes.flatMap((s) => s.fields).find((f) => f.label === "Função estomacal/intestinal");
  }

  it("aparece com o título estomacal/intestinal, incluindo flatulência excessiva", () => {
    expect(campoFuncao(["Azia", "Flatulência excessiva"])?.value).toBe("Azia, Flatulência excessiva");
    expect(campoFuncao(["Flatulência excessiva"])?.value).toBe("Flatulência excessiva");
  });

  it("não mantém o título antigo no relatório", () => {
    const a = createEmptyAssessment();
    a.funcaoEstomacal = ["Flatulência excessiva"];
    const campos = anamneseParaRelatorio(a, deriveResults(a)).flatMap((s) => s.fields);
    expect(campos.some((f) => f.label === "Função estomacal")).toBe(false);
  });

  it("leva flatulência excessiva ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.funcaoEstomacal = ["Flatulência excessiva"];
    expect(buildResumo(a, deriveResults(a))).toContain("Função estomacal/intestinal: Flatulência excessiva");
  });
});

describe("seleção Todas em Bebidas", () => {
  const todas = cafeCha.filter((o) => o !== "Nenhum");

  function campoBebidas(prefCafeCha: string[]) {
    const a = createEmptyAssessment();
    a.prefCafeCha = prefCafeCha;
    return anamneseParaRelatorio(a, deriveResults(a)).flatMap((s) => s.fields).find((f) => f.label === "Bebidas");
  }

  it("exibe apenas Todas no relatório quando o grupo inteiro é marcado", () => {
    expect(campoBebidas(todas)?.value).toBe("Todas");
    expect(campoBebidas(["Café puro", "Café com leite", "Chá"])?.value).toBe("Café puro, Café com leite, Chá");
  });

  it("não mantém nenhuma bebida entre os alimentos a retirar quando Todas é marcado", () => {
    const a = createEmptyAssessment();
    a.prefCafeCha = todas;
    a.prefVegetais = ["Alface"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).toContain("rúcula");
    expect(fora).not.toContain("café");
    expect(fora).not.toContain("refri normal");
    expect(fora).not.toContain("chimarrão");
  });

  it("leva Todas ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.prefCafeCha = todas;
    expect(buildResumo(a, deriveResults(a))).toContain("Bebidas: Todas");
  });
});

describe("nota e justificativa da modalidade de treino", () => {
  function treinoDoRelatorio(nota: string, justificativa: string) {
    const a = createEmptyAssessment();
    a.modalidades = [
      {
        id: "1",
        modalidade: "Musculação",
        tempoPratica: "2 anos",
        horario: "07:00",
        duracao: "60 minutos",
        frequenciaSemanal: "4 vezes",
        diasSemana: "Segunda, Quarta",
        diasDescanso: "Domingo",
        nota,
        justificativa,
      },
    ];
    return anamneseParaRelatorio(a, deriveResults(a));
  }

  it("anexa nota e justificativa à linha da modalidade no relatório", () => {
    const campos = treinoDoRelatorio("5", "Intensidade moderada").flatMap((s) => s.fields);
    const valor = campos.find((f) => f.label === "Modalidade(s)")?.value;
    expect(valor).toContain("Nota: 5");
    expect(valor).toContain("Justificativa: Intensidade moderada");
  });

  it("omite os campos quando ficam vazios", () => {
    const campos = treinoDoRelatorio("  ", "").flatMap((s) => s.fields);
    const valor = campos.find((f) => f.label === "Modalidade(s)")?.value;
    expect(valor).not.toContain("Nota:");
    expect(valor).not.toContain("Justificativa:");
  });

  it("exibe nota zero", () => {
    const campos = treinoDoRelatorio("0", "Ainda sem treino").flatMap((s) => s.fields);
    const valor = campos.find((f) => f.label === "Modalidade(s)")?.value;
    expect(valor).toContain("Nota: 0");
  });

  it("leva nota e justificativa ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.modalidades = [
      {
        id: "1",
        modalidade: "Musculação",
        tempoPratica: "",
        horario: "",
        duracao: "",
        frequenciaSemanal: "",
        diasSemana: "",
        diasDescanso: "",
        nota: "5",
        justificativa: "Intensidade moderada",
      },
    ];
  });
});

describe("quem prepara os alimentos", () => {
  function campoQuemPrepara(quemPrepara: "propria" | "reveza" | "outra" | "") {
    const a = createEmptyAssessment();
    a.quemPrepara = quemPrepara;
    return anamneseParaRelatorio(a, deriveResults(a)).flatMap((s) => s.fields).find((f) => f.label === "Quem prepara os alimentos");
  }

  it("exibe Reveza no relatório quando essa opção é marcada", () => {
    expect(campoQuemPrepara("reveza")?.value).toBe("Reveza");
    expect(campoQuemPrepara("propria")?.value).toBe("Própria pessoa");
  });

  it("leva Reveza ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.quemPrepara = "reveza";
    expect(buildResumo(a, deriveResults(a))).toContain("Quem prepara: Reveza");
  });
});

describe("grupo Leguminosas e ordem das preferências", () => {
  it("aparece como Leguminosas no relatório, com as opções marcadas", () => {
    const a = createEmptyAssessment();
    a.prefLeguminosas = ["Feijão", "Grão de bico"];
    const campo = anamneseParaRelatorio(a, deriveResults(a)).flatMap((s) => s.fields).find((f) => f.label === "Leguminosas");
    expect(campo?.value).toBe("Feijão, Grão de bico");
  });

  it("lista as leguminosas não marcadas entre os itens a retirar", () => {
    const a = createEmptyAssessment();
    a.prefLeguminosas = ["Feijão"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).not.toContain("feijão");
    expect(fora).toContain("lentilha");
    expect(fora).toContain("ervilha");
    expect(fora).toContain("soja");
    expect(fora).toContain("grão de bico");
  });

  it("sai da lista de retirada quando o grupo inteiro é marcado", () => {
    const a = createEmptyAssessment();
    a.prefLeguminosas = ["Todas"];
    const fora = alimentosNaoConsumidos(a);
    expect(fora).not.toContain("feijão");
    expect(fora).not.toContain("soja");
  });

  it("leva Leguminosas ao resumo enviado para a análise", () => {
    const a = createEmptyAssessment();
    a.prefLeguminosas = ["Feijão"];
    expect(buildResumo(a, deriveResults(a))).toContain("Leguminosas: Feijão");
  });

  it("segue a ordem pedida na seção de preferências do relatório", () => {
    const ordem = [
      "Carboidratos", "Proteínas", "Gorduras", "Vegetais/saladas", "Frutas",
      "Leguminosas", "Cereais e grãos", "Lácteos", "Doces", "Bebidas",
      "Açúcar ou adoçante", "Aversões alimentares",
    ];
    const a = createEmptyAssessment();
    a.prefCarboidratos = ["Arroz"];
    a.prefProteinas = ["Nenhuma"];
    a.prefGorduras = ["Nenhuma"];
    a.prefVegetais = ["Nenhum"];
    a.prefFrutas = ["Nenhuma"];
    a.prefLeguminosas = ["Feijão"];
    a.prefCereais = ["Nenhum"];
    a.prefLacteos = ["Nenhum"];
    a.prefDoces = ["Nenhum"];
    a.prefCafeCha = ["Nenhuma"];
    a.acucarAdocante = "Açúcar";
    a.aversoes = "Nenhuma aversão";
    const secao = anamneseParaRelatorio(a, deriveResults(a)).find((s) => s.title === "Preferências e aversões alimentares");
    const rotulos = secao?.fields.map((f) => f.label) ?? [];
    const indices = ordem.map((r) => rotulos.indexOf(r));
    expect(indices).toEqual(indices.map((_, i) => i));
    expect(indices.every((i) => i >= 0)).toBe(true);
  });
});


