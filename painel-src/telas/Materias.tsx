// Lista de matérias: filtros por estado, busca, seleção em lote (publicar, despublicar, lixeira).
import { useEffect, useState } from 'react';
import { api, dataBr } from '../api';
import { Aviso, Botao, Icone, Luz, toast, Vazio } from '../ui';
import { ir, Link, parametro } from '../nav';

const FILTROS: [string, string][] = [['todas', 'Todas'], ['publicadas', 'No ar'], ['agendadas', 'Agendadas'], ['rascunhos', 'Rascunhos'], ['exemplos', 'Exemplo do Lovable'], ['lixeira', 'Lixeira']];

export function Materias() {
  const [filtro, setFiltro] = useState(parametro('filtro') || 'todas');
  const [q, setQ] = useState('');
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [sel, setSel] = useState<number[]>([]);
  const carregar = () => api('artigos', { filtro, q }).then((j) => { setD(j); setSel([]); }).catch((e) => setErro(e.message));
  useEffect(() => { const t = setTimeout(carregar, q ? 250 : 0); return () => clearTimeout(t); }, [filtro, q]);
  useEffect(() => { history.replaceState(null, '', location.pathname + (filtro !== 'todas' ? `?filtro=${filtro}` : '')); }, [filtro]);

  const mudar = async (para: string) => {
    if (para === 'lixeira' && !confirm(`Mandar ${sel.length} matéria(s) para a lixeira? Elas saem do ar, mas dá para restaurar depois.`)) return;
    try { await api('artigos_estado', { ids: sel, para }); toast(para === 'lixeira' ? 'Na lixeira' : para === 'publicado' ? 'No ar' : 'Tiradas do ar'); carregar(); } catch (e: any) { toast(e.message, 'erro'); }
  };
  const agora = d?.agora || new Date().toISOString();
  const estado = (a: any) => a.estado === 'publicado' ? (a.publicado_em > agora ? ['agendada', 'Agendada'] : ['publicado', 'No ar']) : a.estado === 'lixeira' ? ['lixeira', 'Lixeira'] : ['rascunho', 'Rascunho'];
  const todas = d?.artigos || [];
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Matérias</h1><p>Tudo o que sai no portal. Clique numa matéria para editar.</p></div>
        <Botao tipo="amb" icone="mais" onClick={() => ir('/materias/nova')}>Nova matéria</Botao></header>
      <div className="barra-f">
        <div className="abas" role="tablist">{FILTROS.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={filtro === k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{n}{d?.contagem?.[k] ? <small>{d.contagem[k]}</small> : null}</button>)}</div>
        <input className="busca" type="search" placeholder="Buscar pelo título" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar matérias" />
      </div>
      {filtro === 'exemplos' && <Aviso tipo="atencao">Estas matérias vieram do conteúdo de exemplo criado no Lovable (datas em série, autores e números que ninguém confirmou). Estão no ar como estavam. Marque as que não ficam e mande para a lixeira.</Aviso>}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {sel.length > 0 && <div className="lote"><b>{sel.length} selecionada(s)</b>
        {filtro === 'lixeira' ? <Botao onClick={() => mudar('rascunho')}>Restaurar como rascunho</Botao> : <>
          <Botao onClick={() => mudar('publicado')}>Pôr no ar</Botao><Botao onClick={() => mudar('rascunho')}>Tirar do ar</Botao><Botao tipo="perigo" icone="lixo" onClick={() => mudar('lixeira')}>Lixeira</Botao></>}
        <button type="button" className="lk" onClick={() => setSel([])}>Limpar seleção</button></div>}
      {d && (todas.length ? (
        <div className="tabela">
          <div className="tabela__h"><label className="ck"><input type="checkbox" checked={sel.length === todas.length} onChange={(e) => setSel(e.target.checked ? todas.map((a: any) => a.id) : [])} aria-label="Selecionar todas" /></label><span>Matéria</span><span>Editoria</span><span>Situação</span><span>SEO</span></div>
          {todas.map((a: any) => { const [k, n] = estado(a); return (
            <div key={a.id} className={`tabela__l${sel.includes(a.id) ? ' on' : ''}`}>
              <label className="ck"><input type="checkbox" checked={sel.includes(a.id)} onChange={(e) => setSel(e.target.checked ? [...sel, a.id] : sel.filter((x) => x !== a.id))} aria-label={`Selecionar ${a.titulo}`} /></label>
              <Link para={`/materias/${a.id}`} className="tabela__t">
                <span className="mini">{a.capa ? <img src={a.capa} alt="" loading="lazy" /> : <Icone n="imagem" />}</span>
                <span><b>{a.titulo}</b><small>{a.autor || 'Sem autor'} · {dataBr(a.publicado_em || a.atualizado_em)}{a.destaque ? ' · Manchete' : ''}{a.origem === 'exemplo' ? ' · Exemplo do Lovable' : ''}</small></span>
              </Link>
              <span className="tabela__c">{a.cat ? <><i style={{ background: a.cor }} />{a.cat}</> : '—'}</span>
              <span><span className={`est est--${k}`}>{n}</span></span>
              <span className="tabela__luzes"><Luz nota={a.seo_nota} /><Luz nota={a.leitura_nota} /></span>
            </div>
          ); })}
        </div>
      ) : <Vazio titulo="Nenhuma matéria aqui">{filtro === 'lixeira' ? 'A lixeira está vazia.' : 'Comece por "Nova matéria".'}</Vazio>)}
    </div>
  );
}
