// Telas que eram do /admin (site, Academy e clientes): uma lista com busca e um formulário, montados pela descrição
// dos campos de cada coleção. Os dados vêm de registros (SQLite), importados do backup do Supabase de 27/11.
import { useEffect, useMemo, useState } from 'react';
import { api, enviarImagem } from '../api';
import { Aviso, Botao, Campo, Modal, toast, Vazio } from '../ui';

type Tipo = 'texto' | 'area' | 'datahora' | 'check' | 'numero' | 'cor' | 'url' | 'imagem' | 'pdf' | 'select';
export type CampoDef = { k: string; n: string; t?: Tipo; op?: [string, string][]; aux?: 'orgs' | 'cursos' | 'modulos' | 'categorias_curso'; vazio?: string; dica?: string; largo?: boolean };
export type Aba = { col: string; n: string; desc: string; colunas: string[]; campos: CampoDef[]; titulo: string; filtro?: CampoDef; novo?: Record<string, unknown> };

const SIT: [string, string][] = [['published', 'Publicado'], ['draft', 'Rascunho'], ['archived', 'Arquivado']];
export const ST = { k: 'status', n: 'Situação', t: 'select' as Tipo, op: SIT };

function valorTexto(v: unknown, c: CampoDef | undefined, aux: Record<string, { id: string; nome: string }[]>) {
  if (v === null || v === undefined || v === '') return '—';
  if (!c) return String(v);
  if (c.t === 'check') return v ? 'Sim' : 'Não';
  if (c.t === 'datahora') { const d = new Date(String(v).replace(' ', 'T')); return isNaN(+d) ? String(v) : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }); }
  if (c.op) return c.op.find(([k]) => k === v)?.[1] ?? String(v);
  if (c.aux) return aux[c.aux]?.find((x) => x.id === v)?.nome ?? String(v);
  return String(v);
}
const paraInput = (v: unknown) => { if (!v) return ''; const d = new Date(String(v).replace(' ', 'T')); return isNaN(+d) ? '' : new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

export function Colecao({ titulo, desc, abas }: { titulo: string; desc: string; abas: Aba[] }) {
  const [i, setI] = useState(0);
  const aba = abas[Math.min(i, abas.length - 1)];
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [q, setQ] = useState('');
  const [f, setF] = useState('');
  const [ed, setEd] = useState<any>(null);
  const [indo, setIndo] = useState(false);
  const carregar = () => api('colecao', { nome: aba.col }).then((j) => { setD(j); setErro(''); }).catch((e) => setErro(e.message));
  useEffect(() => { setD(null); setQ(''); setF(''); carregar(); }, [aba.col]);

  const aux = d?.aux || {};
  const porK = useMemo(() => Object.fromEntries([...aba.campos, ...(aba.filtro ? [aba.filtro] : [])].map((c) => [c.k, c])), [aba]);
  const lista = (d?.itens || []).filter((r: any) => (!f || r[aba.filtro!.k] === f) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const opcoes = (c: CampoDef): [string, string][] => c.op || (aux[c.aux!] || []).map((x: any) => [x.id, x.nome]);

  const salvar = async () => {
    setIndo(true);
    try { const { id, ...dados } = ed; await api('registro_salvar', { colecao: aba.col, id: id || '', dados }); toast('Salvo'); setEd(null); carregar(); }
    catch (e: any) { toast(e.message, 'erro'); } finally { setIndo(false); }
  };
  const excluir = async () => {
    if (!confirm('Excluir este item? Não dá para desfazer.')) return;
    try { await api('registro_excluir', { colecao: aba.col, id: ed.id }); toast('Excluído'); setEd(null); carregar(); } catch (e: any) { toast(e.message, 'erro'); }
  };
  const subir = async (c: CampoDef, arq: File | undefined) => {
    if (!arq) return;
    try {
      if (c.t === 'imagem') { const r = await enviarImagem(arq); setEd((x: any) => ({ ...x, [c.k]: r.url })); }
      else {
        const dados = await new Promise<string>((ok, nao) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = nao; fr.readAsDataURL(arq); });
        const r = await api('arquivo64', { dados }); setEd((x: any) => ({ ...x, [c.k]: r.url }));
      }
      toast('Arquivo enviado');
    } catch (e: any) { toast(e.message, 'erro'); }
  };

  const campo = (c: CampoDef) => {
    const v = ed?.[c.k];
    const set = (x: unknown) => setEd({ ...ed, [c.k]: x });
    let el;
    switch (c.t) {
      case 'area': el = <textarea rows={c.largo ? 8 : 3} value={v ?? ''} onChange={(e) => set(e.target.value)} />; break;
      case 'check': return <label key={c.k} className="ck-l"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /> {c.n}</label>;
      case 'datahora': el = <input type="datetime-local" value={paraInput(v)} onChange={(e) => set(e.target.value ? new Date(e.target.value).toISOString() : null)} />; break;
      case 'numero': el = <input type="number" value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : e.target.value)} />; break;
      case 'cor': el = <div className="lin2"><input type="color" value={v || '#000000'} onChange={(e) => set(e.target.value)} /><input value={v ?? ''} onChange={(e) => set(e.target.value)} /></div>; break;
      case 'select': el = <select value={v ?? ''} onChange={(e) => set(e.target.value || null)}><option value="">{c.vazio ?? '—'}</option>{opcoes(c).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>; break;
      case 'imagem': case 'pdf': el = <div className="arq">{v && (c.t === 'imagem' ? <img src={v} alt="" /> : <a href={v} target="_blank" rel="noopener">Abrir o arquivo</a>)}
        <input value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder="Endereço do arquivo" />
        <label className="bt bt--claro">Enviar {c.t === 'imagem' ? 'imagem' : 'PDF'}<input type="file" hidden accept={c.t === 'imagem' ? 'image/*' : 'application/pdf'} onChange={(e) => subir(c, e.target.files?.[0])} /></label></div>; break;
      default: el = <input type={c.t === 'url' ? 'url' : 'text'} value={v ?? ''} onChange={(e) => set(e.target.value)} />;
    }
    return <Campo key={c.k} rotulo={c.n} dica={c.dica}>{el}</Campo>;
  };

  return (
    <div className="pg">
      <header className="pg__h"><div><h1>{titulo}</h1><p>{desc}</p></div>
        {d?.editavel && <Botao tipo="amb" icone="mais" onClick={() => setEd({ ...(aba.novo || {}), ...(aba.filtro && f ? { [aba.filtro.k]: f } : {}) })}>Novo</Botao>}</header>
      <div className="barra-f">
        {abas.length > 1 && <div className="abas" role="tablist">{abas.map((a, k) => <button key={a.col} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>{a.n}</button>)}</div>}
        {aba.filtro && d && <select className="busca" value={f} onChange={(e) => setF(e.target.value)} aria-label={aba.filtro.n}><option value="">{aba.filtro.vazio || 'Todos'}</option>{opcoes(aba.filtro).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
        <input className="busca" type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      </div>
      <p className="nota">{aba.desc}</p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {d && (lista.length ? (
        <div className="tb" style={{ ['--cols' as any]: aba.colunas.length }}>
          <div className="tb__h">{aba.colunas.map((k) => <span key={k}>{porK[k]?.n ?? k}</span>)}</div>
          {lista.map((r: any) => (
            <button type="button" key={r.id} className="tb__l" onClick={() => setEd({ ...r })}>
              {aba.colunas.map((k, n) => <span key={k} className={n ? '' : 'tb__t'}>{valorTexto(r[k], porK[k], aux)}</span>)}
            </button>
          ))}
          <div className="tb__p">{lista.length} item(ns)</div>
        </div>
      ) : <Vazio titulo="Nada por aqui">{q || f ? 'Nenhum item com esse filtro.' : 'Esta lista ainda está vazia.'}</Vazio>)}
      <Modal titulo={ed?.id ? `Editar ${aba.titulo}` : `Novo: ${aba.titulo}`} aberto={!!ed} fechar={() => setEd(null)} largo>
        {ed && <div className="form">
          {d?.editavel ? aba.campos.map(campo) : <dl className="ficha">{aba.campos.map((c) => <div key={c.k}><dt>{c.n}</dt><dd>{valorTexto(ed[c.k], c, aux)}</dd></div>)}</dl>}
          {d?.editavel && <div className="form__pe"><Botao tipo="tinta" onClick={salvar} disabled={indo}>{indo ? 'Salvando…' : 'Salvar'}</Botao>{ed.id && <Botao tipo="perigo" icone="lixo" onClick={excluir}>Excluir</Botao>}</div>}
        </div>}
      </Modal>
    </div>
  );
}
