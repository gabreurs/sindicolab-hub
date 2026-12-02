// Relatórios e devolutiva: lista de anunciantes e parceiros com os números do período; por anunciante, resumo, mensagem pronta,
// PDF, prints do banner no site e registro de envio. Mesmo mecanismo do portal da UC.
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, enviarImagem, num } from '../api';
import { Aviso, Botao, Campo, copiar, Icone, toast, Vazio } from '../ui';
import { ir, Link, parametro } from '../nav';
import { APARELHO, baixar, csv, dataBR, gerarPdf, mensagem, resumo, taxa, type Rel } from '../relatorio';

const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const menos = (d: number) => new Date(Date.now() - d * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const PRESETS: [string, () => [string, string]][] = [
  ['7 dias', () => [menos(6), hoje()]],
  ['30 dias', () => [menos(29), hoje()]],
  ['Este mês', () => [hoje().slice(0, 8) + '01', hoje()]],
  ['Mês passado', () => { const d = new Date(); const ini = new Date(d.getFullYear(), d.getMonth() - 1, 1), fim = new Date(d.getFullYear(), d.getMonth(), 0); const f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; return [f(ini), f(fim)]; }],
];

function Periodo({ de, ate, mudar }: { de: string; ate: string; mudar: (de: string, ate: string) => void }) {
  return (
    <div className="periodo">
      <div className="abas">{PRESETS.map(([r, f]) => { const [a, b] = f(); return <button key={r} type="button" className={a === de && b === ate ? 'on' : ''} onClick={() => mudar(a, b)}>{r}</button>; })}</div>
      <label>De <input type="date" value={de} max={ate} onChange={(e) => mudar(e.target.value, ate)} /></label>
      <label>até <input type="date" value={ate} min={de} max={hoje()} onChange={(e) => mudar(de, e.target.value)} /></label>
    </div>
  );
}

function Barras({ dias }: { dias: any[] }) {
  if (dias.length < 2) return null;
  const max = Math.max(1, ...dias.map((d) => +d.exib));
  return <div className="barras barras--rel" role="img" aria-label="Exibições por dia">{dias.map((d) => <div key={d.dia} className="barras__c" title={`${dataBR(d.dia)}: ${num(+d.exib)} exibições, ${num(+d.cliq)} cliques`}><i style={{ height: `${(+d.exib / max) * 100}%` }} /><small>{dias.length <= 16 ? dataBR(d.dia).slice(0, 5) : ''}</small></div>)}</div>;
}

function Tabela({ titulo, col, linhas }: { titulo: string; col: string; linhas: { k: string; nome: any; exib: number; cliq: number }[] }) {
  if (!linhas.length) return null;
  return (
    <section className="caixa">
      <h2>{titulo}</h2>
      <table className="tab-n"><thead><tr><th>{col}</th><th>Exibições</th><th>Cliques</th><th>Taxa</th></tr></thead>
        <tbody>{linhas.map((l) => <tr key={l.k}><td>{l.nome}</td><td>{num(+l.exib)}</td><td>{num(+l.cliq)}</td><td>{taxa(+l.cliq, +l.exib)}</td></tr>)}</tbody></table>
    </section>
  );
}

function Lista({ de, ate, mudar }: { de: string; ate: string; mudar: (a: string, b: string) => void }) {
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  useEffect(() => { api('relatorios', { de, ate }).then(setD).catch((e) => setErro(e.message)); }, [de, ate]);
  const q = `de=${de}&ate=${ate}`;
  const linha = (href: string, nome: string, exib: number, cliq: number, env?: string) => (
    <li key={href}><Link para={href}><b>{nome}</b><span>{num(+exib)} exibições · {num(+cliq)} cliques · taxa {taxa(+cliq, +exib)}</span><span className={env ? '' : 'pendente'}>{env ? `Enviado em ${dataBR(env)}` : 'Ainda não enviado'}</span><Icone n="seta" /></Link></li>
  );
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Relatórios</h1><p>Os números de cada anunciante e parceiro, e o relatório em PDF para mandar a eles.</p></div></header>
      <Periodo de={de} ate={ate} mudar={mudar} />
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {d && <>
        {d.inicio && de < d.inicio && <p className="nota">A contagem começou em {dataBR(d.inicio)}. Antes disso não há números.</p>}
        {!d.inicio && <Aviso>Ainda não há nenhuma exibição contada. A contagem começa quando o portal recebe visitas.</Aviso>}
        {d.sem_devolutiva.length > 0 && <Aviso tipo="atencao"><b>Terminaram e ainda não tiveram relatório:</b> {d.sem_devolutiva.map((c: any, i: number) => <span key={c.id}>{i ? '; ' : ''}<Link para={`/relatorios/anunciante/${c.anunciante_id}?campanha=${c.id}&de=${c.inicio}&ate=${c.fim}`}>{c.anunciante}: {c.nome}</Link> (terminou em {dataBR(c.fim)})</span>)}</Aviso>}
        <div className="kpis">
          <div className="kpi"><span>Exibições de todos os banners</span><b>{num(+d.total.exib)}</b></div>
          <div className="kpi"><span>Cliques</span><b>{num(+d.total.cliq)}</b></div>
          <div className="kpi"><span>Taxa de clique</span><b>{taxa(+d.total.cliq, +d.total.exib)}</b></div>
        </div>
        <section className="caixa"><div className="caixa__h"><h2>Anunciantes</h2><Botao onClick={() => csv([['Anunciante', 'Exibições', 'Cliques', 'Taxa'], ...d.anunciantes.map((a: any) => [a.nome, a.exib, a.cliq, taxa(+a.cliq, +a.exib)])], `anunciantes-${de}-a-${ate}.csv`)}>Baixar planilha</Botao></div>
          {d.anunciantes.length ? <ul className="quais">{d.anunciantes.map((a: any) => linha(`/relatorios/anunciante/${a.id}?${q}`, a.nome, a.exib, a.cliq, d.enviados_a[a.id]))}</ul> : <Vazio titulo="Nenhum anunciante" />}</section>
        <section className="caixa"><h2>Patrocinadores (logos)</h2>
          <ul className="quais">{d.apoiadores.filter((a: any) => +a.ativo || +a.exib).map((a: any) => linha(`/relatorios/apoiador/${a.id}?${q}`, a.nome, a.exib, a.cliq, d.enviados_p[a.id]))}</ul></section>
      </>}
    </div>
  );
}

function Detalhe({ tipo, id, de, ate, mudar }: { tipo: 'anunciante' | 'apoiador'; id: number; de: string; ate: string; mudar: (a: string, b: string) => void }) {
  const [campanha, setCampanha] = useState(+parametro('campanha') || 0);
  const [r, setR] = useState<Rel | null>(null);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState('');
  const [legenda, setLegenda] = useState('');
  const arq = useRef<HTMLInputElement>(null);
  const carregar = () => api(tipo === 'anunciante' ? 'relatorio' : 'relatorio', { [tipo]: id, campanha, de, ate }).then(setR).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, [tipo, id, campanha, de, ate]);
  const frases = useMemo(() => (r ? resumo(r) : []), [r]);
  const msg = useMemo(() => (r ? mensagem(r) : ''), [r]);
  if (!r) return <div className="pg">{erro ? <Aviso tipo="erro">{erro}</Aviso> : <div className="carregando">Carregando…</div>}</div>;
  const t = { exib: +r.total.exib, cliq: +r.total.cliq };
  const pecasAtivas = (r.pecas || []).filter((p: any) => !campanha || +p.campanha_id === campanha);
  const lugares = [...new Map(pecasAtivas.filter((p: any) => p.situacao === 'ativa').flatMap((p: any) => p.posicoes.map((k: string) => [k, { k, nome: r.posicoes?.[k]?.nome, href: `${r.posicoes?.[k]?.pagina || '/portal/'}?banner=${p.id}` }]))).values()];
  const pdf = async () => {
    setIndo('pdf');
    try {
      const b = await gerarPdf(r, { pecas: pecasAtivas, prints: tipo === 'anunciante' ? r.prints || [] : [] });
      baixar(b, `relatorio-${r.alvo.nome.toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-')}-${de}-a-${ate}.pdf`);
    } catch (e: any) { toast('Não foi possível gerar o PDF: ' + e.message, 'erro'); } finally { setIndo(''); }
  };
  const marcar = async () => { try { await api('envio_marcar', { tipo, alvo: id, de, ate }); toast('Marcado como enviado'); carregar(); } catch (e: any) { toast(e.message, 'erro'); } };
  const subirPrint = async (f: File) => {
    setIndo('print');
    try { const up = await enviarImagem(f, { max: 1600 }); await api('print_salvar', { anunciante: id, arquivo: up.url, legenda }); setLegenda(''); toast('Print guardado'); carregar(); }
    catch (e: any) { toast(e.message, 'erro'); } finally { setIndo(''); }
  };
  const colar = async () => {
    try {
      const itens = await (navigator.clipboard as any).read();
      for (const it of itens) { const tipoImg = it.types.find((x: string) => x.startsWith('image/')); if (tipoImg) { const b = await it.getType(tipoImg); await subirPrint(new File([b], 'print.png', { type: tipoImg })); return; } }
      toast('Não há imagem copiada. Tire o print e tente de novo.', 'erro');
    } catch { toast('O navegador não deixou colar. Use "Escolher arquivo".', 'erro'); }
  };
  const tirarPrint = async (pid: number) => { if (!confirm('Tirar este print do relatório?')) return; await api('print_tirar', { id: pid }).catch(() => {}); carregar(); };
  const pos = r.posicoes || {};
  return (
    <div className="pg">
      <header className="pg__h"><div><Link para={`/relatorios?de=${de}&ate=${ate}`} className="lk"><Icone n="volta" />Relatórios</Link><h1>{r.alvo.nome}</h1><p>{tipo === 'apoiador' ? 'Logo na faixa de patrocinadores do portal' : 'Anunciante'}</p></div></header>
      <div className="lin">
        <Periodo de={de} ate={ate} mudar={mudar} />
        {tipo === 'anunciante' && (r.campanhas || []).length > 1 && <select className="sel-c" value={campanha} onChange={(e) => setCampanha(+e.target.value)} aria-label="Campanha"><option value={0}>Todas as campanhas</option>{(r.campanhas || []).map((c: any) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
      </div>
      {r.inicio && de < r.inicio && <p className="nota">A contagem começou em {dataBR(r.inicio)}. Antes disso não há números.</p>}
      <section className="caixa">
        <h2>{dataBR(de)} a {dataBR(ate)}</h2>
        {frases.length ? <p className="resumo">{frases.join(' ')}</p> : <p className="nota">Nenhuma exibição contada neste período.</p>}
        <div className="kpis kpis--3">
          <div className="kpi"><span>Exibições</span><b>{num(t.exib)}</b></div>
          <div className="kpi"><span>Cliques</span><b>{num(t.cliq)}</b></div>
          <div className="kpi"><span>Taxa de clique</span><b>{taxa(t.cliq, t.exib)}</b></div>
        </div>
        <div className="mandar">
          <Campo rotulo="Mensagem pronta para mandar junto com o PDF"><textarea rows={6} value={msg} readOnly /></Campo>
          <div className="lin">
            <Botao tipo="amb" onClick={pdf} disabled={!!indo}>{indo === 'pdf' ? 'Gerando o PDF…' : 'Baixar o relatório em PDF'}</Botao>
            {msg && <Botao icone="copiar" onClick={() => copiar(msg)}>Copiar a mensagem</Botao>}
            <Botao icone="ok" onClick={marcar}>Marcar como enviado</Botao>
          </div>
        </div>
      </section>
      {tipo === 'anunciante' && <section className="caixa">
        <h2>Prints do banner no site</h2>
        <p className="nota">Abra o banner no site (o link não conta como exibição), tire o print e cole aqui. Os prints entram no PDF.</p>
        {lugares.length > 0 && <div className="lugares">{lugares.map((l: any) => <a key={l.k} className="bt bt--claro" href={l.href} target="_blank" rel="noopener"><Icone n="olho" />{l.nome}</a>)}</div>}
        <div className="lin"><input className="leg" value={legenda} onChange={(e) => setLegenda(e.target.value)} placeholder="Legenda do próximo print (opcional)" />
          <Botao onClick={colar} disabled={indo === 'print'}>{indo === 'print' ? 'Guardando…' : 'Colar print copiado'}</Botao>
          <Botao onClick={() => arq.current?.click()} disabled={indo === 'print'}>Escolher arquivo</Botao></div>
        <input ref={arq} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) subirPrint(f); e.target.value = ''; }} />
        {(r.prints || []).length > 0 && <div className="prints">{(r.prints || []).map((p: any) => <figure key={p.id}><img src={p.arquivo} alt="" loading="lazy" /><figcaption>{p.legenda || dataBR(p.quando)}<button type="button" className="lk lk--perigo" onClick={() => tirarPrint(p.id)}>Tirar</button></figcaption></figure>)}</div>}
      </section>}
      {(t.exib || t.cliq) ? <>
        <section className="caixa"><h2>Exibições por dia</h2><Barras dias={r.por_dia} /></section>
        <div className="duas">
          {r.por_posicao && <Tabela titulo="Por lugar do site" col="Lugar" linhas={r.por_posicao.map((l: any) => ({ k: l.pos, nome: pos[l.pos]?.nome || l.pos, exib: l.exib, cliq: l.cliq }))} />}
          {r.por_peca && <Tabela titulo="Por banner" col="Banner" linhas={r.por_peca.map((l: any) => ({ k: l.id, nome: l.nome, exib: l.exib, cliq: l.cliq }))} />}
          {r.por_campanha && !campanha && r.por_campanha.length > 1 && <Tabela titulo="Por campanha" col="Campanha" linhas={r.por_campanha.map((l: any) => ({ k: l.id, nome: l.nome, exib: l.exib, cliq: l.cliq }))} />}
          <Tabela titulo="Por aparelho" col="Aparelho" linhas={r.por_aparelho.map((l: any) => ({ k: l.disp, nome: APARELHO[l.disp] || l.disp, exib: l.exib, cliq: l.cliq }))} />
        </div>
      </> : null}
      {r.envios.length > 0 && <section className="caixa"><h2>Já enviados</h2><ul className="lista-s">{r.envios.map((e: any) => <li key={e.id}><span>{dataBR(e.quando)}: período de {dataBR(e.de)} a {dataBR(e.ate)}</span><small>{e.por}</small></li>)}</ul></section>}
    </div>
  );
}

export function Relatorios({ rota }: { rota: string }) {
  const [de, setDe] = useState(parametro('de') || menos(29));
  const [ate, setAte] = useState(parametro('ate') || hoje());
  const mudar = (a: string, b: string) => { setDe(a); setAte(b); const u = new URL(location.href); u.searchParams.set('de', a); u.searchParams.set('ate', b); history.replaceState(null, '', u); };
  const m = rota.match(/^\/relatorios\/(anunciante|apoiador)\/(\d+)$/);
  if (m) return <Detalhe key={rota} tipo={m[1] as any} id={+m[2]} de={de} ate={ate} mudar={mudar} />;
  return <Lista de={de} ate={ate} mudar={mudar} />;
}
