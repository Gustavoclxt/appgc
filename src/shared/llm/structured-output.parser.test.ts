import { expect, it } from "vitest";
import { LlmInvalidOutputError } from "./domain/llm.errors";
import { parseJsonObject } from "./structured-output.parser";

it("lê JSON puro", () => {
  expect(parseJsonObject('{"a":[1,2]}')).toEqual({ a: [1, 2] });
});

it("lê o objeto mesmo com texto ou cerca de código em volta", () => {
  expect(parseJsonObject('Segue:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
});

it("rejeita resposta sem objeto ou com objeto quebrado", () => {
  expect(() => parseJsonObject("sem json")).toThrow(LlmInvalidOutputError);
  expect(() => parseJsonObject("{ quebrado")).toThrow(LlmInvalidOutputError);
  expect(() => parseJsonObject("")).toThrow("Resposta da análise em formato inesperado.");
});
