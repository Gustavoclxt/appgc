import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { novoId } from "@/lib/assessment/initial-state";
import { agruparItensPorRefeicao, chaveDiario, composicaoParaRelatorio, type ComposicaoDiario } from "@/lib/assessment/diet-composition";
import { copiarRefeicao, numeralRomano, opcoesCopiarRefeicao, opcoesDeLocal } from "@/lib/assessment/food-diary";
import type { Refeicao } from "@/lib/assessment/types";
import { RowButton, Select, TextInput } from "./fields";

export function novaRefeicaoAtipica(): Refeicao {
  return { id: novoId(), refeicao: "", horario: "", local: "", alimentos: [{ id: novoId(), alimento: "", quantidade: "" }] };
}

interface Props {
  refeicoes: Refeicao[];
  onChange: (refeicoes: Refeicao[]) => void;
  composicao: ComposicaoDiario | null;
  calculando: boolean;
  onCalcular: () => void;
  onCopiarR24h: () => void;
  refeicoesR24h: Refeicao[];
  r24h?: ReactNode;
}

export function AtypicalDay({ refeicoes, onChange, composicao, calculando, onCalcular, onCopiarR24h, refeicoesR24h, r24h }: Props) {
  const comp = composicaoParaRelatorio(composicao);
  const [foco, setFoco] = useState<string | null>(null);
  const [progresso, setProgresso] = useState(0);
  useEffect(() => {
    if (!calculando) {
      setProgresso(0);
      return;
    }
    const timer = setInterval(
      () => setProgresso((p) => (p < 95 ? p + Math.max(1, Math.round((95 - p) / 12)) : p)),
      400,
    );
    return () => clearInterval(timer);
  }, [calculando]);
  const refs = useRef(new Map<string, HTMLInputElement>());
  useEffect(() => {
    if (!foco) return;
    refs.current.get(foco)?.focus();
    setFoco(null);
  }, [foco, refeicoes]);
  const atualizar = (id: string, patch: Partial<Refeicao>) => onChange(refeicoes.map(r => r.id === id ? { ...r, ...patch } : r));
  const adicionarAlimento = (r: Refeicao) => {
    const item = { id: novoId(), alimento: "", quantidade: "" };
    atualizar(r.id, { alimentos: [...r.alimentos, item] });
    return item.id;
  };
  return (
    <section aria-labelledby="dia-atipico-titulo" className="mt-6 border-t border-line pt-6">
      <h2 id="dia-atipico-titulo" className="mb-5 font-display text-base font-semibold tracking-tight">Dia atípico</h2>
      <div className="space-y-4">
        {refeicoes.map((r, i) => (
          <div key={r.id} className="rounded-lg bg-card/50 p-4 ring-1 ring-line">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
              <div className="flex items-center gap-2">
                <span className="w-8 shrink-0 text-right font-mono text-sm font-semibold text-ink-soft">
                  {numeralRomano(i + 1)}.
                </span>
                <div className="flex-1">
                  <TextInput value={r.refeicao} placeholder="Refeição" onChange={v => atualizar(r.id, { refeicao: v })} />
                </div>
              </div>
              <TextInput type="time" value={r.horario} onChange={v => atualizar(r.id, { horario: v })} />
              <Select value={r.local} placeholder="Local" options={opcoesDeLocal(r.local)} onChange={v => atualizar(r.id, { local: v })} />
              <RowButton className="bg-paper hover:bg-line/60 h-auto whitespace-normal" onClick={() => onChange(refeicoes.filter(x => x.id !== r.id))}>Remover refeição</RowButton>
            </div>
            <div className="mt-3 flex justify-end">
              <div className="w-full sm:w-[200px]">
                <Select
                  value=""
                  placeholder="Copiar refeição"
                  ariaLabel="Copiar refeição"
                  options={opcoesCopiarRefeicao(refeicoesR24h, r.id)}
                  onChange={origemId => { if (origemId) onChange(copiarRefeicao(refeicoes, r.id, origemId, novoId, refeicoesR24h)); }}
                />
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-line/70 pt-4">
              {r.alimentos.map((item, i) => (
                <div key={item.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <TextInput value={item.alimento} placeholder="Alimento" inputRef={el => { if (el) refs.current.set(item.id, el); else refs.current.delete(item.id); }} onChange={v => atualizar(r.id, { alimentos: r.alimentos.map(x => x.id === item.id ? { ...x, alimento: v } : x) })} />
                  <TextInput value={item.quantidade} placeholder="Quantidade" onChange={v => atualizar(r.id, { alimentos: r.alimentos.map(x => x.id === item.id ? { ...x, quantidade: v } : x) })} onKeyDown={e => { if (e.key === "Tab" && !e.shiftKey && i === r.alimentos.length - 1) { e.preventDefault(); setFoco(adicionarAlimento(r)); } }} />
                  <RowButton className="bg-paper hover:bg-line/60 h-auto whitespace-normal" onClick={() => atualizar(r.id, { alimentos: r.alimentos.filter(x => x.id !== item.id) })}>Remover alimento</RowButton>
                </div>
              ))}
              <RowButton className="bg-paper hover:bg-line/60" onClick={() => adicionarAlimento(r)}>+ Adicionar alimento</RowButton>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => onChange([...refeicoes, novaRefeicaoAtipica()])}>+ Adicionar refeição</Button>
          <Button onClick={onCopiarR24h} className="h-auto whitespace-normal text-center text-[13px]">Copiar R24h</Button>
        </div>
      </div>
      <div className="mt-6 flex justify-center">
        <Button disabled={calculando} onClick={onCalcular} className="h-auto whitespace-normal text-center text-[13px]">{calculando ? `Calculando… ${progresso}%` : "Calcular R24h + dia atípico"}</Button>
      </div>
      {(comp || r24h) && (
        <div className="mt-4 rounded-[14px] bg-accent p-5 text-white" aria-live="polite">
          {r24h && (
            <div className="mb-5 border-b-2 border-white/20 pb-5">
              <h3 className="mb-2 font-display text-sm font-semibold">Recordatório 24 horas</h3>
              {r24h}
            </div>
          )}
          {comp && <>
          <h3 className="mb-2 font-display text-sm font-semibold">Dia atípico</h3>
          {composicao?.chave !== chaveDiario(refeicoes) && <p className="mb-3 text-xs">O dia atípico foi alterado. Recalcule para atualizar.</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {comp.totais.map(t => <div key={t.label}><p className="text-[11px] opacity-70">{t.label}</p><p className={`mt-1 font-mono text-sm tabular-nums ${t.label === "Calorias totais" ? "font-bold" : ""}`}>{t.valor}</p></div>)}
          </div>
          {(() => {
            const grupos = agruparItensPorRefeicao(composicao?.itens ?? [], refeicoes);
            const fmt1 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
            return grupos.map((g, n) => (
              <div key={n} className="mt-3 border-t border-white/20 pt-3 first:mt-0 first:border-t-0 first:pt-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                  {g.horario ? `${g.horario} - ` : ""}
                  {g.nome}
                  {" • "}
                  {Math.round(g.kcal).toLocaleString("pt-BR")} kcal
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {g.itens.map((i, m) => (
                    <li key={m} className="text-[12px] leading-snug">
                      <span className="text-white">
                        {[i.alimento, i.quantidade].filter(Boolean).join(" — ")}
                      </span>
                      <span className="block font-mono text-[11px] text-white/60">
                        {`${Math.round(i.kcal)} kcal · CHO ${fmt1(i.carboidratos)} g · PTN ${fmt1(i.proteinas)} g · LIP ${fmt1(i.lipidios)} g`}
                        {i.fonte ? ` · ${i.fonte}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ));
          })()}
          </>}
        </div>
      )}
    </section>
  );
}