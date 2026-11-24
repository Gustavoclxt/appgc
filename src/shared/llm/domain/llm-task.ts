/**
 * Catálogo das tarefas que consomem LLM. Toda chamada informa a tarefa:
 * é ela que define o modelo (`llm-model.config.ts`) e identifica o consumo no log.
 */
export const LLM_TASKS = [
  "clinical-analysis",
  "exam-extraction",
  "anthropometry-extraction",
  "diet-composition",
] as const;

export type LlmTask = (typeof LLM_TASKS)[number];
