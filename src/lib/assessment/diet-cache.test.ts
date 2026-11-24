import { expect, it } from "vitest";
import {
  comCacheDeComposicao,
  criarCacheComposicao,
  type CacheComposicao,
} from "./diet-composition";

it("recalcular o mesmo alimento mantém as mesmas calorias", async () => {
  let chamada = 0;
  const calc = comCacheDeComposicao(new Map() as CacheComposicao, async itens => {
    chamada++;
    return itens.map(i => ({ ...i, kcal: 100 * chamada, carboidratos: 0, proteinas: 0, lipidios: 0, fonte: "TACO" }));
  });
  const itens = [{ alimento: "Arroz", quantidade: "100 g", refeicao: "Almoço" }] as never;
  const a = await calc(itens);
  const b = await calc(itens);
  expect(a[0]!.kcal).toBe(100);
  expect(b[0]!.kcal).toBe(100);
});

const item = (alimento: string) => ({ alimento, quantidade: "100 g", refeicao: "Almoço" });

it("só os alimentos ainda não calculados chegam ao cálculo", async () => {
  const pedidos: string[][] = [];
  const calc = comCacheDeComposicao(criarCacheComposicao(10), async (itens) => {
    pedidos.push(itens.map((i) => i.alimento));
    return itens.map((i) => ({ ...i, kcal: 50, carboidratos: 1, proteinas: 1, lipidios: 1, fonte: "TACO" }));
  });

  await calc([item("Arroz"), item("Feijão")]);
  const segundo = await calc([item("arroz "), item("Frango"), item("Feijão")]);

  expect(pedidos).toEqual([["Arroz", "Feijão"], ["Frango"]]);
  expect(segundo.map((i) => i.kcal)).toEqual([50, 50, 50]);
});

it("alimento que a IA deixou sem resposta não fica preso no cache", async () => {
  let chamada = 0;
  const calc = comCacheDeComposicao(criarCacheComposicao(10), async (itens) => {
    chamada++;
    const kcal = chamada === 1 ? 0 : 130;
    return itens.map((i) => ({ ...i, kcal, carboidratos: 0, proteinas: 0, lipidios: 0, fonte: kcal ? "TACO" : "" }));
  });

  expect((await calc([item("Arroz")]))[0]!.kcal).toBe(0);
  expect((await calc([item("Arroz")]))[0]!.kcal).toBe(130);
  expect(chamada).toBe(2);
});

it("alimento sem calorias com fonte informada é resposta válida e fica no cache", async () => {
  let chamada = 0;
  const calc = comCacheDeComposicao(criarCacheComposicao(10), async (itens) => {
    chamada++;
    return itens.map((i) => ({ ...i, kcal: 0, carboidratos: 0, proteinas: 0, lipidios: 0, fonte: "TACO" }));
  });

  await calc([item("Água")]);
  await calc([item("Água")]);
  expect(chamada).toBe(1);
});

it("o cache respeita o teto descartando o alimento mais antigo", () => {
  const cache = criarCacheComposicao(2);
  const valor = { kcal: 1, carboidratos: 0, proteinas: 0, lipidios: 0, fonte: "TACO" } as never;
  cache.set("a", valor);
  cache.set("b", valor);
  cache.set("c", valor);
  cache.set("c", valor);

  expect([...cache.keys()]).toEqual(["b", "c"]);
});
