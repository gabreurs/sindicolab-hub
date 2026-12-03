// Banners: anunciante > campanha (período, peso, exclusiva) > peças (arte, link, posições, assuntos). Mesmo mecanismo da UC.
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, dataBr, enviarImagem, num, pct } from '../api';
import { Aviso, Botao, Campo, Icone, Modal, toast, Vazio } from '../ui';
import type { Eu } from '../nav';

/** A arte serve na posição quando a proporção fica a até 9% da do formato (regra da UC). */
const cabe = (w: number, h: number, pw: number, ph: number) => !!w && !!h && Math.abs(w / h / (pw / ph) - 1) <= 0.09;
const SIT: Record<string, string> = { ativa: 'No ar', pausada: 'Pausada', encerrada: 'Encerrada' };

function Peca({ p, pos }: { p: any; pos: any }) {
  if (p.tipo === 'adsense') return <div className="peca-prev peca-prev--gads"><b>Google AdSense</b><span>Bloco {p.arte}</span></div>;
  if (p.tipo === 'composta') {
    const a = p.arte || {};
    return <div className={`peca-prev pc--${a.tema || 'base'}`}><img src={a.logo} alt="" /><span>{a.titulo}</span></div>;
  }
  return <img className="peca-img" src={p.arte} alt={p.nome} loading="lazy" />;
}

function FormCampanha({ c, anunciantes, salvo }: { c: any; anunciantes: any[]; salvo: () => void }) {
  const [f, setF] = useState({ anunciante: c?.anunciante || '', nome: c?.nome || '', inicio: c?.inicio || new Date().toISOString().slice(0, 10), fim: c?.fim || '', peso: c?.peso || 1, exclusiva: !!+(c?.exclusiva || 0), situacao: c?.situacao || 'ativa' });
  const [erro, setErro] = useState('');
  const m = (k: string, v: any) => setF({ ...f, [k]: v });
  const salvar = async () => { try { await api('campanha_salvar', { id: c?.id || 0, ...f }); toast('Campanha salva'); salvo(); } catch (e: any) { setErro(e.message); } };
  return (
    <div className="form">
      <Campo rotulo="Anunciante"><input list="anunciantes" value={f.anunciante} onChange={(e) => m('anunciante', e.target.value)} placeholder="Nome da empresa" /><datalist id="anunciantes">{anunciantes.map((a) => <option key={a.id} value={a.nome} />)}</datalist></Campo>
      <Campo rotulo="Nome da campanha"><input value={f.nome} onChange={(e) => m('nome', e.target.value)} placeholder="ex.: Lançamento dezembro" /></Campo>
      <div className="lin2"><Campo rotulo="Começa em"><input type="date" value={f.inicio} onChange={(e) => m('inicio', e.target.value)} /></Campo>
        <Campo rotulo="Termina em" dica="Vazio: sem data para acabar."><input type="date" value={f.fim} onChange={(e) => m('fim', e.target.value)} /></Campo></div>
      <div className="lin2"><Campo rotulo="Peso no sorteio" dica="1 é o normal. Peso 4 aparece 4 vezes mais que peso 1."><input type="number" min={1} max={10} value={f.peso} onChange={(e) => m('peso', +e.target.value)} /></Campo>
        <Campo rotulo="Situação"><select value={f.situacao} onChange={(e) => m('situacao', e.target.value)}><option value="ativa">No ar</option><option value="pausada">Pausada</option><option value="encerrada">Encerrada</option></select></Campo></div>
      <label className="ck-l"><input type="checkbox" checked={f.exclusiva} onChange={(e) => m('exclusiva', e.target.checked)} /> Exclusiva: enquanto estiver no ar, só ela aparece nas posições das peças dela</label>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Botao tipo="tinta" onClick={salvar}>Salvar campanha</Botao>
    </div>
  );
}

function FormPeca({ p, campanha, posicoes, categorias, salvo }: { p: any; campanha: any; posicoes: Record<string, any>; categorias: any[]; salvo: () => void }) {
  const comp = p?.tipo === 'composta';
  const [tipo, setTipo] = useState<string>(p?.tipo || 'imagem');
  const gads = tipo === 'adsense';
  const [f, setF] = useState({ nome: p?.nome || '', arte: comp ? '' : p?.arte || '', arte_movel: p?.arte_movel || '', link: p?.link || '', w: +(p?.w || 0), h: +(p?.h || 0), posicoes: p?.posicoes || [], temas: p?.temas || [], situacao: p?.situacao || 'ativa' });
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');
  const arq = useRef<HTMLInputElement>(null);
  const arqM = useRef<HTMLInputElement>(null);
  const m = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }));
  const subir = async (a: File, movel: boolean) => {
    setIndo(true); setErro('');
    try {
      const r = await enviarImagem(a, { original: true });
      if (movel) m('arte_movel', r.url);
      else {
        setF((x: any) => ({ ...x, arte: r.url, w: r.w, h: r.h, nome: x.nome || a.name.replace(/\.\w+$/, ''),
          posicoes: x.posicoes.length ? x.posicoes : Object.keys(posicoes).filter((k) => cabe(r.w, r.h, posicoes[k].w, posicoes[k].h)) }));
      }
    } catch (e: any) { setErro(e.message); } finally { setIndo(false); }
  };
  const tog = (k: 'posicoes' | 'temas', v: string) => m(k, f[k].includes(v) ? f[k].filter((x: string) => x !== v) : [...f[k], v]);
  const salvar = async () => { try { await api('peca_salvar', { id: p?.id || 0, campanha_id: campanha.id, tipo, ...f, nome: f.nome || (gads ? 'AdSense' : f.nome) }); toast('Peça salva'); salvo(); } catch (e: any) { setErro(e.message); } };
  const grupos = useMemo(() => Object.entries(posicoes).reduce((g: any, [k, v]: any) => ((g[v.grupo] ||= []).push([k, v]), g), {}), [posicoes]);
  return (
    <div className="form">
      {!p && <div className="seg" role="radiogroup" aria-label="Tipo de peça">
        {[['imagem', 'Arte do anunciante'], ['adsense', 'Google AdSense']].map(([k, r]) => <button key={k} type="button" role="radio" aria-checked={tipo === k} className={tipo === k ? 'on' : ''} onClick={() => setTipo(k)}>{r}</button>)}
      </div>}
      {gads ? <>
        <Campo rotulo="ID do bloco de anúncio" dica="No AdSense: Anúncios > Por bloco de anúncios > Display. É o número de data-ad-slot no código."><input inputMode="numeric" value={f.arte} onChange={(e) => m('arte', e.target.value)} placeholder="ex.: 1234567890" /></Campo>
        <Aviso>O Google escolhe o anúncio e a altura. Nas posições marcadas, a peça disputa o espaço pelo peso da campanha, como qualquer patrocinador. Os cliques dentro do anúncio do Google aparecem só no AdSense.</Aviso>
      </> : comp ? <Aviso>Esta peça foi montada em HTML no portal antigo (logo e texto). Quando o anunciante mandar a arte, crie uma peça nova com a imagem e pause esta.</Aviso> : <>
        <div className="arte-up">
          {f.arte ? <img src={f.arte} alt="" /> : <Icone n="imagem" t={28} />}
          <div><b>{f.arte ? `${f.w} × ${f.h} px` : 'Arte do banner'}</b><small>JPG, PNG, WebP ou GIF, do jeito que o anunciante mandou.</small>
            <Botao onClick={() => arq.current?.click()} disabled={indo}>{indo ? 'Enviando…' : f.arte ? 'Trocar arte' : 'Enviar arte'}</Botao></div>
          <input ref={arq} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { const a = e.target.files?.[0]; if (a) subir(a, false); e.target.value = ''; }} />
        </div>
        <div className="arte-up arte-up--p">
          {f.arte_movel ? <img src={f.arte_movel} alt="" /> : <Icone n="imagem" />}
          <div><b>Arte para celular (opcional)</b><small>Se o anunciante mandou uma versão estreita, ela entra nas telas pequenas.</small>
            <div className="lin"><Botao onClick={() => arqM.current?.click()} disabled={indo}>{f.arte_movel ? 'Trocar' : 'Enviar'}</Botao>{f.arte_movel && <button type="button" className="lk lk--perigo" onClick={() => m('arte_movel', '')}>Tirar</button>}</div></div>
          <input ref={arqM} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { const a = e.target.files?.[0]; if (a) subir(a, true); e.target.value = ''; }} />
        </div></>}
      <Campo rotulo="Nome da peça"><input value={f.nome} onChange={(e) => m('nome', e.target.value)} /></Campo>
      {!gads && <Campo rotulo="Link ao clicar" dica="Vazio: o banner aparece sem clique."><input value={f.link} onChange={(e) => m('link', e.target.value)} placeholder="https://" /></Campo>}
      <fieldset className="pos"><legend>Onde aparece</legend>
        {Object.entries(grupos).map(([g, l]: any) => <div key={g} className="pos__g"><small>{g}</small>{l.map(([k, v]: any) => {
          const ok = comp || gads || cabe(f.w, f.h, v.w, v.h);
          return <label key={k} className={`ck-l${ok ? '' : ' off'}`} title={ok ? '' : `A arte não tem a proporção de ${v.w}×${v.h}`}><input type="checkbox" checked={f.posicoes.includes(k)} onChange={() => tog('posicoes', k)} /> {v.nome} <small>{v.formato_nome} {v.w}×{v.h}{!ok && f.w ? ' · proporção diferente' : ''}</small></label>;
        })}</div>)}
      </fieldset>
      <fieldset className="pos"><legend>Só em matérias destes assuntos (opcional)</legend>
        <div className="temas">{categorias.map((c) => <label key={c.slug} className={`chip${f.temas.includes(c.slug) ? ' on' : ''}`}><input type="checkbox" checked={f.temas.includes(c.slug)} onChange={() => tog('temas', c.slug)} />{c.nome}</label>)}</div>
        <small className="nota">Com assunto marcado, a peça entra só nas matérias e editorias desse assunto, e tem prioridade nelas.</small>
      </fieldset>
      <Campo rotulo="Situação"><select value={f.situacao} onChange={(e) => m('situacao', e.target.value)}><option value="ativa">No ar</option><option value="pausada">Pausada</option></select></Campo>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Botao tipo="tinta" onClick={salvar} disabled={indo}>Salvar peça</Botao>
    </div>
  );
}

/** ID do editor do AdSense (vale para o portal todo) e situação do /ads.txt. */
function AdSense({ d, admin, salvo }: { d: any; admin: boolean; salvo: () => void }) {
  const [v, setV] = useState(d?.cliente || '');
  const [erro, setErro] = useState('');
  useEffect(() => setV(d?.cliente || ''), [d?.cliente]);
  const salvar = async () => { setErro(''); try { const r = await api('adsense_salvar', { cliente: v }); toast(r.cliente ? 'AdSense salvo' : 'AdSense desligado'); salvo(); } catch (e: any) { setErro(e.message); } };
  return (
    <section className="gads">
      <div className="gads__t"><b>Google AdSense</b>
        <small>{d?.cliente ? <>Editor <code>{d.cliente}</code> · ads.txt {d.ads_txt ? 'publicado' : 'não encontrado na raiz do site'}</> : 'Desligado. Com o ID do editor salvo, dá para criar peças do tipo AdSense em qualquer campanha.'}</small></div>
      {admin && <div className="gads__f"><input value={v} onChange={(e) => setV(e.target.value)} placeholder="ca-pub-0000000000000000" aria-label="ID do editor do AdSense" /><Botao onClick={salvar}>Salvar</Botao></div>}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
    </section>
  );
}

export function Banners({ eu }: { eu: Eu; rota: string }) {
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [modal, setModal] = useState<any>(null);
  const carregar = () => api('midia').then(setD).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);
  const fechar = () => { setModal(null); carregar(); };
  const noAr = (c: any) => c.situacao === 'ativa' && c.inicio <= d.hoje && (!c.fim || c.fim >= d.hoje);
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Banners</h1><p>Cada espaço do portal mostra uma peça por página aberta, sorteada pelo peso da campanha. Números dos últimos 30 dias.</p></div>
        <Botao tipo="amb" icone="mais" onClick={() => setModal({ tipo: 'campanha', c: null })}>Nova campanha</Botao></header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {d && <AdSense d={d.adsense} admin={eu.papel === 'admin'} salvo={carregar} />}
      {d && (d.campanhas.length ? d.campanhas.map((c: any) => {
        const tot = c.pecas.reduce((s: any, p: any) => ({ exib: s.exib + p.n.exib, cliq: s.cliq + p.n.cliq }), { exib: 0, cliq: 0 });
        return (
          <section key={c.id} className={`camp${noAr(c) ? '' : ' camp--off'}`}>
            <header className="camp__h">
              <div><h2>{c.anunciante}</h2><small>{c.nome} · {dataBr(c.inicio)}{c.fim ? ` a ${dataBr(c.fim)}` : ', sem data para acabar'} · peso {c.peso}{+c.exclusiva ? ' · exclusiva' : ''}</small></div>
              <span className={`est est--${noAr(c) ? 'publicado' : 'rascunho'}`}>{noAr(c) ? 'No ar' : SIT[c.situacao] || c.situacao}</span>
              <div className="camp__n"><span><b>{num(tot.exib)}</b> exibições</span><span><b>{num(tot.cliq)}</b> cliques</span><span><b>{pct(tot.cliq, tot.exib)}</b> taxa</span></div>
              <div className="lin"><Botao onClick={() => setModal({ tipo: 'campanha', c })}>Editar</Botao><Botao icone="mais" onClick={() => setModal({ tipo: 'peca', c, p: null })}>Peça</Botao></div>
            </header>
            <div className="pecas">{c.pecas.map((p: any) => (
              <article key={p.id} className={`pc${p.situacao === 'ativa' ? '' : ' pc--off'}`}>
                <button type="button" className="pc__arte" onClick={() => setModal({ tipo: 'peca', c, p })} aria-label={`Editar ${p.nome}`}><Peca p={p} pos={d.posicoes} /></button>
                <div className="pc__t"><b>{p.nome}</b><small>{p.posicoes.map((k: string) => d.posicoes[k]?.nome).filter(Boolean).join(' · ') || 'Sem posição'}</small>
                  {p.temas.length > 0 && <small>Assuntos: {p.temas.join(', ')}</small>}
                  <small>{num(p.n.exib)} exibições · {num(p.n.cliq)} cliques{p.link ? '' : ' · sem link'}{p.situacao !== 'ativa' ? ' · pausada' : ''}</small></div>
                {p.tipo === 'adsense' ? <span className="ib" title="O anúncio do Google só aparece no site publicado" /> : <a className="ib" href={`${d.posicoes[p.posicoes[0]]?.pagina || '/portal/'}?banner=${p.id}`} target="_blank" rel="noopener" title="Ver no site (não conta)"><Icone n="olho" /></a>}
              </article>
            ))}{!c.pecas.length && <p className="nota">Nenhuma peça. Use "+ Peça" para enviar a arte.</p>}</div>
          </section>
        );
      }) : <Vazio titulo="Nenhuma campanha ainda" />)}
      <Modal titulo={modal?.tipo === 'campanha' ? (modal.c ? 'Editar campanha' : 'Nova campanha') : modal?.p ? 'Editar peça' : `Nova peça: ${modal?.c?.anunciante || ''}`} aberto={!!modal} fechar={() => setModal(null)} largo={modal?.tipo === 'peca'}>
        {modal?.tipo === 'campanha' && <FormCampanha c={modal.c} anunciantes={d?.anunciantes || []} salvo={fechar} />}
        {modal?.tipo === 'peca' && <FormPeca p={modal.p} campanha={modal.c} posicoes={d.posicoes} categorias={d.categorias} salvo={fechar} />}
      </Modal>
    </div>
  );
}
