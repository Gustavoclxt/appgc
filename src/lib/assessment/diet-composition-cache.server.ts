import { criarCacheComposicao } from "./diet-composition";

/**
 * Cache de composição compartilhado entre todos os atendimentos, na memória do servidor.
 * Guarda só alimento + quantidade e seus macros — nenhum dado do paciente.
 * "Arroz 100 g" calculado uma vez não gera nova chamada de IA enquanto o servidor
 * estiver de pé; some a cada reinício ou publicação, o que também renova os valores.
 */
export const cacheComposicaoServidor = criarCacheComposicao(5000);
