// Telas que eram do /admin (site, Academy e clientes): uma lista com busca e um formulário, montados pela descrição
// dos campos de cada coleção. Os dados vêm de registros (SQLite), importados do backup do Supabase de 27/11.
import { useEffect, useMemo, useState } from 'react';
import { api, enviarImagem } from '../api';
import { Modal, toast } from '../ui';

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
      case 'check': return <label key={c.k} className="pn-chk"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /><span>{c.n}</span></label>;
      case 'datahora': el = <input type="datetime-local" value={paraInput(v)} onChange={(e) => set(e.target.value ? new Date(e.target.value).toISOString() : null)} />; break;
      case 'numero': el = <input type="number" value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : e.target.value)} />; break;
      case 'cor': el = <span className="pn-cor"><input type="color" value={v || '#000000'} onChange={(e) => set(e.target.value)} /><input value={v ?? ''} onChange={(e) => set(e.target.value)} /></span>; break;
      case 'select': el = <select value={v ?? ''} onChange={(e) => set(e.target.value || null)}><option value="">{c.vazio ?? '—'}</option>{opcoes(c).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>; break;
      case 'imagem': case 'pdf': el = <span className="pn-arq">{v && (c.t === 'imagem' ? <img src={v} alt="" /> : <a href={v} target="_blank" rel="noopener">Abrir o arquivo</a>)}
        <input value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder="Endereço do arquivo" />
        <span className="pn-b">Enviar {c.t === 'imagem' ? 'imagem' : 'PDF'}<input type="file" className="pn-so" accept={c.t === 'imagem' ? 'image/*' : 'application/pdf'} onChange={(e) => subir(c, e.target.files?.[0])} /></span></span>; break;
      default: el = <input type={c.t === 'url' ? 'url' : 'text'} value={v ?? ''} onChange={(e) => set(e.target.value)} />;
    }
    return <label key={c.k} className="pn-c"><span>{c.n}</span>{el}{c.dica && <small className="pn-fraco">{c.dica}</small>}</label>;
  };

  return (
    <>
      <div className="pn-cab"><h1>{titulo}</h1>
        {d?.editavel && <button type="button" className="pn-b pn-b--ok" onClick={() => setEd({ ...(aba.novo || {}), ...(aba.filtro && f ? { [aba.filtro.k]: f } : {}) })}>Novo</button>}
        <p>{desc}</p></div>
      {abas.length > 1 && <nav className="pn-fichas" aria-label="Listas">{abas.map((a, k) => <button key={a.col} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{a.n}</button>)}</nav>}
      <div className="pn-busca">
        {aba.filtro && d && <select className="pn-campo" value={f} onChange={(e) => setF(e.target.value)} aria-label={aba.filtro.n}><option value="">{aba.filtro.vazio || 'Todos'}</option>{opcoes(aba.filtro).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
        <input className="pn-campo" type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      </div>
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      <section className="pn-caixa">
        <p className="pn-fraco">{aba.desc}</p>
        {!d ? <p className="pn-fraco">Carregando…</p> : lista.length ? (
          <div className="pn-tab pn-tab--lista">
            <table>
              <thead><tr>{aba.colunas.map((k) => <th key={k} scope="col">{porK[k]?.n ?? k}</th>)}</tr></thead>
              <tbody>{lista.map((r: any) => (
                <tr key={r.id} tabIndex={0} onClick={() => setEd({ ...r })} onKeyDown={(e) => e.key === 'Enter' && setEd({ ...r })}>
                  {aba.colunas.map((k, n) => n ? <td key={k}>{valorTexto(r[k], porK[k], aux)}</td> : <th key={k} scope="row">{valorTexto(r[k], porK[k], aux)}</th>)}
                </tr>
              ))}</tbody>
            </table>
            <p className="pn-fraco">{lista.length} {lista.length === 1 ? 'item' : 'itens'}. Clique numa linha para {d.editavel ? 'editar' : 'ver'}.</p>
          </div>
        ) : <p className="pn-vazio">{q || f ? 'Nenhum item com esse filtro.' : 'Esta lista ainda está vazia.'}</p>}
      </section>
      <Modal titulo={ed?.id ? `Editar ${aba.titulo}` : `Novo: ${aba.titulo}`} aberto={!!ed} fechar={() => setEd(null)} largo>
        {ed && <div className="pn pn-form pn-modal">
          {d?.editavel ? aba.campos.map(campo) : <dl className="ficha">{aba.campos.map((c) => <div key={c.k}><dt>{c.n}</dt><dd>{valorTexto(ed[c.k], c, aux)}</dd></div>)}</dl>}
          {d?.editavel && <div className="pn-pe"><button type="button" className="pn-b pn-b--ok" onClick={salvar} disabled={indo}>{indo ? 'Salvando…' : 'Salvar'}</button>{ed.id && <button type="button" className="pn-link1 pn-link1--sai" onClick={excluir}>Excluir</button>}</div>}
        </div>}
      </Modal>
    </>
  );
}
