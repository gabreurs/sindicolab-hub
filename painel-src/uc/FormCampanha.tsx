// Quando entra, quando sai e como divide o lugar (painel da UC).
import { useState } from 'react';
import { enviar, P } from './enviar';

export type Venda = 'rotativa' | 'preferencial' | 'exclusiva';
export type DadosForm = { anunciante: string; nome: string; inicio: string; fim: string; venda: Venda; situacao: 'ativa' | 'pausada' };
const VENDA: [Venda, string, string][] = [
  ['rotativa', 'Reveza com os outros', 'Aparece um de cada vez, todos o mesmo tanto.'],
  ['exclusiva', 'Fica sozinho', 'Só ele aparece no lugar escolhido. Os outros saem enquanto ele estiver no ar.'],
  ['preferencial', 'Aparece mais que os outros', 'Reveza, mas aparece 4 vezes mais que um banner comum.'],
];
export const corpoCampanha = ({ venda, ...d }: DadosForm) => ({ ...d, fim: d.fim || null, exclusiva: venda === 'exclusiva', preferencial: venda === 'preferencial' });
const mais = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

export function QuandoComo({ d, p, hoje, nova }: { d: DadosForm; p: <K extends keyof DadosForm>(k: K, v: DadosForm[K]) => void; hoje: string; nova?: boolean }) {
  const [jaEntrou] = useState(!nova && d.inicio <= hoje), [antes] = useState(d.inicio <= hoje ? d.inicio : hoje);
  const depois = d.inicio > hoje;
  return (
    <>
      <div className="pn-par">
        <fieldset className="pn-esc">
          <legend>Quando entra no ar?</legend>
          <label className="pn-op"><input type="radio" name="entra" checked={!depois} onChange={() => p('inicio', antes)} /><span>{jaEntrou ? 'Já entrou' : 'Hoje'}</span></label>
          <label className="pn-op"><input type="radio" name="entra" checked={depois} onChange={() => p('inicio', mais(hoje, 1))} /><span>Em uma data</span></label>
          {depois && <label className="pn-c pn-c--data"><span className="pn-so">Data de entrada</span><input type="date" value={d.inicio} min={mais(hoje, 1)} onChange={(e) => e.target.value > hoje && p('inicio', e.target.value)} /></label>}
        </fieldset>
        <fieldset className="pn-esc">
          <legend>Quando sai do ar?</legend>
          <label className="pn-op"><input type="radio" name="sai" checked={!d.fim} onChange={() => p('fim', '')} /><span>Sem data, eu tiro quando quiser</span></label>
          <label className="pn-op"><input type="radio" name="sai" checked={!!d.fim} onChange={() => p('fim', d.fim || mais(depois ? d.inicio : hoje, 30))} /><span>Em uma data</span></label>
          {d.fim && <label className="pn-c pn-c--data"><span className="pn-so">Data de saída</span><input type="date" value={d.fim} min={d.inicio} onChange={(e) => e.target.value && p('fim', e.target.value)} /></label>}
        </fieldset>
      </div>
      <fieldset className="pn-ops">
        <legend>Se houver outro banner no mesmo lugar:</legend>
        {VENDA.map(([v, n, t]) => <label key={v}><input type="radio" name="venda" checked={d.venda === v} onChange={() => p('venda', v)} /><span><b>{n}</b>{t}</span></label>)}
      </fieldset>
    </>
  );
}

export function FormCampanha({ id, anunciantes, inicial, hoje }: { id: number; anunciantes: string[]; inicial: DadosForm; hoje: string }) {
  const [d, setD] = useState(inicial);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const p = <K extends keyof DadosForm>(k: K, v: DadosForm[K]) => setD((a) => ({ ...a, [k]: v }));
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setIndo(true);
    try { await enviar(`campanhas/${id}`, corpoCampanha(d)); location.href = P(`/banners/${id}?ok=salvo`); }
    catch (x) { setErro((x as Error).message); setIndo(false); }
  }
  return (
    <form className="pn-form" onSubmit={salvar}>
      <QuandoComo d={d} p={p} hoje={hoje} />
      <div className="pn-par">
        <label className="pn-c"><span>Anunciante</span><input list="anunciantes" value={d.anunciante} onChange={(e) => p('anunciante', e.target.value)} maxLength={80} required /></label>
        <datalist id="anunciantes">{anunciantes.map((a) => <option key={a} value={a} />)}</datalist>
        <label className="pn-c"><span>Nome da campanha</span><input value={d.nome} onChange={(e) => p('nome', e.target.value)} maxLength={80} required /></label>
      </div>
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      <div className="pn-pe"><button className="pn-b pn-b--ok" disabled={indo}>Salvar mudanças</button></div>
    </form>
  );
}
