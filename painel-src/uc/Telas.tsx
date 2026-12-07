// Telas no modelo do painel da UC: Início, Banners (por anunciante, por lugar, parceiros), campanha, novo banner,
// relatórios, pessoas e matérias. Os dados vêm da API do SíndicoLab; a estrutura e o texto seguem o painel da UC.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../api';
import type { Eu } from '../nav';
import { mensagem, resumo, APARELHO, type Rel } from '../relatorio';
import { Acessos } from './Acessos';
import { Artes } from './Artes';
import { Arte } from './Banner';
import { conflitos, dataBR, estado, mesBR, num, ocupacao, quando, quemEsta, somaDias, type Campanha } from './campanhas';
import { Mandar, Parceiros, Prints } from './Devolutiva';
import { P } from './enviar';
import { FormCampanha } from './FormCampanha';
import { NovoBanner } from './NovoBanner';
import { Abas, Barras, Carregando, Falhou, Filtros, Mapa, NovoBotao, Numeros, Selo, SemNumeros, Situacao, Tabela } from './pecas';
import { FORMATOS, POSICOES, type Posicao } from './posicoes';

/** Busca os dados da tela e devolve [dados, erro]. */
function useDados<T = any>(f: () => Promise<T>, deps: unknown[] = []): [T | null, string] {
  const [d, setD] = useState<T | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => { setD(null); f().then(setD).catch((e) => setErro(e.message)); }, deps);
  return [d, erro];
}
const Espera = ({ erro }: { erro: string }) => (erro ? <Falhou t={erro} /> : <Carregando />);

/** Campanhas com o estado calculado (mesma regra da UC). */
type Midia = { hoje: string; inicio: string; campanhas: Campanha[]; anunciantes: { id: number; nome: string }[]; temas: { slug: string; nome: string }[]; adsense: { cliente: string; ads_txt: boolean } };
async function midia(): Promise<Midia> {
  const m = await api('uc_midia');
  m.campanhas = m.campanhas.map((c: Campanha) => ({ ...c, estado: estado(c, m.hoje) }));
  return m;
}
const pode = (eu: Eu, area: 'artigos' | 'banners' | 'pessoas') => eu.papel === 'admin' || (area === 'artigos' ? ['editor', 'redacao'] : area === 'banners' ? ['editor', 'midia'] : []).includes(eu.papel);
const params = () => Object.fromEntries(new URLSearchParams(location.search)) as Record<string, string>;

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ICONE = {
  art: <svg viewBox="0 0 24 24" {...S} aria-hidden><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>,
  lista: <svg viewBox="0 0 24 24" {...S} aria-hidden><path d="M4 6h16M4 12h16M4 18h10" /></svg>,
  novo: <svg viewBox="0 0 24 24" {...S} aria-hidden><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M12 9v6M9 12h6" /></svg>,
  ver: <svg viewBox="0 0 24 24" {...S} aria-hidden><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M3 9h18M7 13h5v4H7zM15 13h3M15 17h3" /></svg>,
  pdf: <svg viewBox="0 0 24 24" {...S} aria-hidden><path d="M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9.5 14.5 12 17l2.5-2.5" /></svg>,
  gente: <svg viewBox="0 0 24 24" {...S} aria-hidden><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20c.6-3.6 3.2-5.5 6.5-5.5 1.5 0 2.8.4 3.9 1.1M18 14v6M15 17h6" /></svg>,
  curso: <svg viewBox="0 0 24 24" {...S} aria-hidden><path d="M2.5 9 12 5l9.5 4-9.5 4z" /><path d="M6.5 11v5c3 2 8 2 11 0v-5" /></svg>,
  predio: <svg viewBox="0 0 24 24" {...S} aria-hidden><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 8h1M14 8h1M9 12h1M14 12h1M10.5 20.5v-4h3v4" /></svg>,
};

/* ── Início ── */
export function Inicio({ eu }: { eu: Eu }) {
  const bn = pode(eu, 'banners'), ar = pode(eu, 'artigos');
  const [d, erro] = useDados(async () => {
    const [m, n, r, a] = await Promise.all([bn ? midia() : null, bn ? api('numeros') : null, bn ? api('relatorios') : null, ar ? api('artigos', { filtro: 'todas' }) : null]);
    return { m, n, r, a };
  });
  if (!d) return <Espera erro={erro} />;
  const { m, n, r, a } = d;
  const noAr = m ? m.campanhas.filter((c) => c.estado === 'no ar') : [];
  const quantos = new Set(noAr.map((c) => c.anunciante_id)).size;
  const limite = m ? somaDias(m.hoje, 15) : '';
  const resolver: { c: { id: number; anunciante: string; nome: string }; t: string; h?: string }[] = m ? [
    ...noAr.filter((c) => c.fim && c.fim <= limite).map((c) => ({ c, t: `sai do ar em ${dataBR(c.fim!)}` })),
    ...m.campanhas.filter((c) => c.estado === 'sem arte').map((c) => ({ c, t: 'está sem banner em nenhum lugar' })),
    ...(r?.sem_devolutiva || []).map((x: any) => ({ c: { id: +x.id, anunciante: x.anunciante, nome: x.nome }, t: `terminou em ${dataBR(x.fim)} e ainda não teve relatório enviado`, h: P(`/relatorios?anunciante=${x.anunciante_id}&campanha=${x.id}&de=${x.inicio}&ate=${x.fim}`) })),
  ] : [];
  const serie = (n?.por_dia || []) as any[];
  const t = serie.reduce((s, x) => ({ exib: s.exib + +x.exib, cliq: s.cliq + +x.cliq }), { exib: 0, cliq: 0 });
  const dias: { dia: string; exib: number }[] = [];
  if (n) for (let x = n.de; x <= n.ate; x = somaDias(x, 1)) dias.push({ dia: x, exib: +(serie.find((s) => s.dia === x)?.exib || 0) });
  const c = a?.contagem || {};
  const cartoes: [string, string, string, ReactNode][] = [
    ...(ar ? ([[P('/materias/nova'), 'Escrever uma matéria', 'Com análise de SEO e de leitura enquanto você escreve.', ICONE.art], [P('/materias'), 'Ver e editar as matérias', `${num(c.publicadas || 0)} no portal${c.rascunhos ? ` e ${c.rascunhos} ${c.rascunhos === 1 ? 'rascunho' : 'rascunhos'}` : ''}.`, ICONE.lista]] as [string, string, string, ReactNode][]) : []),
    ...(bn ? ([[P('/banners/nova'), 'Colocar um banner no portal', 'Envie a imagem e escolha onde ela aparece.', ICONE.novo],
      [P('/banners'), 'Ver e trocar os banners', quantos ? `Hoje há ${quantos === 1 ? '1 anunciante' : `${quantos} anunciantes`} no ar.` : 'Nenhum banner no ar agora.', ICONE.ver],
      [P('/relatorios'), 'Baixar um relatório', 'Pronto para enviar ao anunciante, com mensagem.', ICONE.pdf]] as [string, string, string, ReactNode][]) : []),
  ];
  if (eu.papel === 'admin') cartoes.push([P('/academy/cursos'), 'Cuidar da Academy', 'Cursos, aulas e o que cada cliente vê.', ICONE.curso], [P('/clientes/organizacoes'), 'Clientes da Academy', 'Organizações, domínios, marca e membros.', ICONE.predio], [P('/pessoas'), 'Dar acesso a alguém', 'A pessoa recebe um link e cria a própria senha.', ICONE.gente]);
  return (
    <>
      <div className="pn-cab"><h1>Olá, {eu.nome.split(' ')[0]}. O que você quer fazer?</h1></div>
      <nav className="pn-fazer" aria-label="O que fazer">{cartoes.map(([h, x, y, i]) => <a href={h} key={h}>{i}<b>{x}</b><span>{y}</span></a>)}</nav>
      {ar && c.exemplos > 0 && <p className="pn-nota">{c.exemplos} matérias no ar vieram do conteúdo de exemplo do Lovable (datas em série e números que ninguém confirmou). <a href={P('/materias?filtro=exemplos')}>Ver e decidir quais ficam</a></p>}
      {bn && resolver.length > 0 && (
        <section className="pn-caixa">
          <h2>Precisa da sua atenção</h2>
          <ul className="pn-lista">{resolver.map(({ c: x, t: y, h }) => <li key={x.id + y}><a href={h || P(`/banners/${x.id}`)}>{x.anunciante}: {x.nome}</a> {y}.</li>)}</ul>
        </section>
      )}
      {bn && n && (
        <section className="pn-caixa">
          <h2>{m && n.de < m.inicio ? `Desde ${dataBR(m.inicio)}, quando a contagem começou` : 'Últimos 30 dias'}</h2>
          <Numeros s={t} />
          {t.exib ? <Barras titulo="Exibições por dia" unidade={['exibição', 'exibições']} pontos={dias.filter((x) => !m || x.dia >= m.inicio).map((x) => ({ r: dataBR(x.dia).slice(0, 5), longo: dataBR(x.dia), v: x.exib }))} /> : <SemNumeros />}
        </section>
      )}
    </>
  );
}

/* ── Banners por anunciante ── */
function Cartao({ c, hoje }: { c: Campanha; hoje: string }) {
  const lugares = [...new Set(c.pecas.filter((p) => p.situacao === 'ativa').flatMap((p) => p.posicoes))];
  const imgs = c.pecas.slice(0, 4);
  return (
    <a className="pn-camp" href={P(`/banners/${c.id}`)}>
      <span className="pn-camp__i">{imgs.map((p) => { const f = POSICOES[p.posicoes[0]]?.formato || 'super', w = p.w || FORMATOS[f].w, h = p.h || FORMATOS[f].h; return <span key={p.id} style={{ width: w / h > 3 ? 210 : w / h > 2 ? 150 : 84 }}><Arte p={p} /></span>; })}</span>
      <span className="pn-camp__t">
        <b>{c.nome}</b>
        <span>{lugares.length > 3 ? `${lugares.length} lugares do portal` : lugares.map((p) => POSICOES[p].nome).join('; ') || 'Nenhum lugar marcado'}</span>
        <span>{quando(c, hoje)}{c.exclusiva ? '. Fica sozinho no lugar' : c.preferencial ? '. Aparece mais que os outros' : ''}</span>
      </span>
      <Selo e={c.estado} />
      <span className="pn-camp__v">Abrir</span>
    </a>
  );
}
function PorAnunciante({ l, hoje }: { l: Campanha[]; hoje: string }) {
  const nomes = [...new Set(l.map((c) => c.anunciante))];
  return <>{nomes.map((n) => <section className="pn-caixa pn-anun" key={n}><h2>{n}</h2>{l.filter((c) => c.anunciante === n).map((c) => <Cartao c={c} hoje={hoje} key={c.id} />)}</section>)}</>;
}
function AdSense({ a }: { a: Midia['adsense'] }) {
  const [v, setV] = useState(a.cliente);
  const [msg, setMsg] = useState('');
  const salvar = async () => { setMsg(''); try { const r = await api('adsense_salvar', { cliente: v }); setMsg(r.cliente ? (r.ads_txt ? 'Salvo. O /ads.txt já está no ar.' : 'Salvo, mas o /ads.txt não pôde ser gravado no servidor.') : 'AdSense desligado.'); } catch (e: any) { setMsg(e.message); } };
  return (
    <details className="pn-caixa pn-mais">
      <summary>Google AdSense {a.cliente ? '(ligado)' : '(desligado)'}</summary>
      <p className="pn-fraco">Com o ID do editor salvo, um bloco do AdSense entra como banner numa campanha e reveza com os outros. Salvar o ID também cria o /ads.txt do portal.</p>
      <div className="pn-pe"><input className="pn-campo" value={v} onChange={(e) => setV(e.target.value)} placeholder="ca-pub-0000000000000000" aria-label="ID do editor do AdSense" /><button type="button" className="pn-b" onClick={salvar}>Salvar</button></div>
      {msg && <p className="pn-fraco">{msg}</p>}
    </details>
  );
}
export function Banners() {
  const [m, erro] = useDados(midia);
  if (!m) return <Espera erro={erro} />;
  const dentro = m.campanhas.filter((c) => c.estado === 'no ar' || c.estado === 'agendada' || c.estado === 'sem arte'), fora = m.campanhas.filter((c) => !dentro.includes(c));
  return (
    <>
      <div className="pn-cab"><h1>Banners</h1><NovoBotao /></div>
      <Abas atual="anunciante" />
      {dentro.length ? <PorAnunciante l={dentro} hoje={m.hoje} /> : <p className="pn-vazio">Nenhum banner no ar.</p>}
      {fora.length > 0 && <details className="pn-fora"><summary>Fora do ar ({fora.length})</summary><PorAnunciante l={fora} hoje={m.hoje} /></details>}
      <AdSense a={m.adsense} />
    </>
  );
}

/* ── Banners por lugar do portal ── */
export function Lugares() {
  const [m, erro] = useDados(midia);
  if (!m) return <Espera erro={erro} />;
  const o = ocupacao(m.campanhas);
  const grupos = [...new Set(o.map((x) => POSICOES[x.pos].grupo))];
  const nomeTema = (t: string) => m.temas.find((x) => x.slug === t)?.nome || t;
  return (
    <>
      <div className="pn-cab"><h1>Banners</h1><NovoBotao /></div>
      <Abas atual="lugar" />
      {grupos.map((g) => (
        <section className="pn-caixa" key={g}>
          <h2>{g}</h2>
          <ul className="pn-slots">
            {o.filter((x) => POSICOES[x.pos].grupo === g).map(({ pos, itens }) => {
              const f = FORMATOS[POSICOES[pos].formato];
              return (
                <li key={pos}>
                  <Mapa pos={pos} />
                  <div>
                    <h3>{POSICOES[pos].curto}</h3>
                    <p className="pn-fraco">{f.w} × {f.h} px. <a href={POSICOES[pos].pagina} target="_blank" rel="noreferrer">Ver no portal</a></p>
                    {itens.map(({ campanha: c, peca, parte, temas }) => (
                      <a className="pn-slots__b" key={c.id} href={P(`/banners/${c.id}`)}>
                        <Arte p={peca} />
                        <span>{c.anunciante}<small>{temas.length ? `Só em ${temas.map(nomeTema).join(', ')}` : parte === null ? 'Não aparece agora: outro está sozinho aqui' : parte < 1 ? `Aparece em ${Math.round(parte * 100)}% das vezes` : itens.some((i) => i.temas.length) ? 'Nas outras páginas' : 'Sempre aparece'}</small></span>
                      </a>
                    ))}
                    {!itens.length && <p className="pn-fraco">Livre. O espaço fica escondido no portal.</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

/* ── Parceiros ── */
export function ParceirosPg() {
  const [d, erro] = useDados(() => api('apoiadores'));
  if (!d) return <Espera erro={erro} />;
  return (
    <>
      <div className="pn-cab"><h1>Banners</h1><NovoBotao /></div>
      <Abas atual="parceiros" />
      <section className="pn-caixa">
        <h2>Quem apoia o portal</h2>
        <p className="pn-fraco">Logos da faixa de patrocinadores no fim da página inicial, na ordem em que aparecem.</p>
        <Parceiros lista={d.lista} />
      </section>
    </>
  );
}

/* ── Uma campanha ── */
const OK: Record<string, string> = {
  publicado: 'Pronto, o banner já está no portal.', agendado: 'Pronto, o banner está agendado.', salvo: 'Mudanças salvas. O portal já está atualizado.',
  removido: 'Banner removido do portal.', retirado: 'Os banners desta campanha saíram do portal.', voltou: 'Os banners desta campanha voltaram para o portal.',
};
export function CampanhaPg({ id }: { id: number }) {
  const [m, erro] = useDados(midia, [id]);
  if (!m) return <Espera erro={erro} />;
  const c = m.campanhas.find((x) => x.id === id);
  if (!c) return <><div className="pn-cab"><a className="pn-volta" href={P('/banners')}>Banners</a><h1>Campanha não encontrada</h1></div></>;
  const ok = params().ok;
  const ini = m.inicio, de = c.inicio > ini ? c.inicio : ini, ate = c.fim && c.fim < m.hoje ? c.fim : m.hoje;
  const avisos = conflitos(c, m.campanhas);
  const primeiro = c.pecas.find((p) => p.situacao === 'ativa' && p.posicoes.length)?.posicoes[0];
  return (
    <>
      <div className="pn-cab">
        <a className="pn-volta" href={P('/banners')}>Banners</a>
        <h1>{c.anunciante}</h1>
        <Selo e={c.estado} />
        <p>{c.nome}. {quando(c, m.hoje)}.</p>
      </div>
      {ok && OK[ok] && <p className="pn-feito" role="status">{OK[ok]}{ok === 'publicado' && primeiro && <> <a href={POSICOES[primeiro].pagina} target="_blank" rel="noreferrer">Ver no portal</a></>}</p>}
      {avisos.length > 0 && <div className="pn-nota">{avisos.map((a) => <p key={a}>{a}</p>)}</div>}
      <div className="pn-pe">
        <a className="pn-b" href={P(`/relatorios?anunciante=${c.anunciante_id}&campanha=${c.id}&de=${de <= ate ? de : ate}&ate=${ate}`)}>Baixar relatório</a>
        {c.estado !== 'encerrada' && <Situacao id={c.id} ativa={c.situacao === 'ativa'} />}
      </div>
      <section className="pn-caixa"><h2>Banners desta campanha</h2><Artes campanha={c.id} pecas={c.pecas} temas={m.temas} quem={quemEsta(m.campanhas)} /></section>
      <section className="pn-caixa"><h2>Números até agora</h2><Numeros s={{ exib: c.exib || 0, cliq: c.cliq || 0 }} /></section>
      <section className="pn-caixa">
        <h2>Datas e como aparece</h2>
        <FormCampanha id={c.id} hoje={m.hoje} anunciantes={m.anunciantes.map((a) => a.nome)}
          inicial={{ anunciante: c.anunciante, nome: c.nome, inicio: c.inicio, fim: c.fim || '', venda: c.exclusiva ? 'exclusiva' : c.preferencial ? 'preferencial' : 'rotativa', situacao: c.situacao as 'ativa' | 'pausada' }} />
      </section>
    </>
  );
}

/* ── Novo banner ── */
export function NovaPg() {
  const [m, erro] = useDados(midia);
  if (!m) return <Espera erro={erro} />;
  const mes = mesBR(m.hoje.slice(0, 7));
  return (
    <>
      <div className="pn-cab"><a className="pn-volta" href={P('/banners')}>Banners</a><h1>Colocar um banner no portal</h1></div>
      <NovoBanner anunciantes={m.anunciantes.map((a) => a.nome)} temas={m.temas} quem={quemEsta(m.campanhas)} hoje={m.hoje} nomePadrao={mes[0].toUpperCase() + mes.slice(1)} />
    </>
  );
}

/* ── Relatórios ── */
const vz = (n: number, u: string, p: string) => `${num(n)} ${n === 1 ? u : p}`;
function Graficos({ r }: { r: Rel }) {
  const ini = r.inicio && r.de < r.inicio && r.inicio <= r.ate ? r.inicio : r.de;
  const pts: { dia: string; exib: number; cliq: number }[] = [];
  for (let x = ini; x <= r.ate && pts.length < 800; x = somaDias(x, 1)) { const d = r.por_dia.find((y: any) => y.dia === x); pts.push({ dia: x, exib: +(d?.exib || 0), cliq: +(d?.cliq || 0) }); }
  const curto = pts.length <= 62;
  const serie = curto ? pts.map((d) => ({ r: dataBR(d.dia).slice(0, 5), longo: dataBR(d.dia), ...d }))
    : [...pts.reduce((m, d) => { const k = d.dia.slice(0, 7), o = m.get(k) || { exib: 0, cliq: 0 }; m.set(k, { exib: o.exib + d.exib, cliq: o.cliq + d.cliq }); return m; }, new Map<string, { exib: number; cliq: number }>())].map(([k, v]) => ({ r: k.slice(5) + '/' + k.slice(2, 4), longo: mesBR(k), ...v }));
  const passo = curto ? 'por dia' : 'por mês';
  return (
    <div className="pn-2">
      <Barras titulo={`Exibições ${passo}`} unidade={['exibição', 'exibições']} pontos={serie.map((s) => ({ r: s.r, longo: s.longo, v: s.exib }))} />
      <Barras titulo={`Cliques ${passo}`} unidade={['clique', 'cliques']} pontos={serie.map((s) => ({ r: s.r, longo: s.longo, v: s.cliq }))} />
    </div>
  );
}
function Enviados({ l }: { l: any[] }) {
  if (!l.length) return null;
  return <section className="pn-caixa"><h2>Já enviados</h2><ul className="pn-lista">{l.map((e) => <li key={e.id}>{dataBR(e.quando)}: período de {dataBR(e.de)} a {dataBR(e.ate)}, por {e.por}.</li>)}</ul></section>;
}
const soma = (x: any) => ({ exib: +x.exib || 0, cliq: +x.cliq || 0 });
export function RelatoriosPg() {
  const q = params();
  const hoje0 = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const de = q.de || somaDias(q.ate || hoje0, -29), ate = q.ate || hoje0;
  const an = +q.anunciante || 0, ap = +q.apoiador || 0, cp = +q.campanha || 0;
  const [d, erro] = useDados(async () => {
    if (!an && !ap) return { lista: await api('relatorios', { de, ate }) };
    const [rel, m] = await Promise.all([api('relatorio', ap ? { apoiador: ap, de, ate } : { anunciante: an, campanha: cp, de, ate }), ap ? null : midia()]);
    return { rel, m };
  });
  if (!d) return <Espera erro={erro} />;
  const datas = `de=${de}&ate=${ate}`;
  if (d.lista) {
    const l = d.lista, hoje = l.ate;
    const nota = l.inicio && de < l.inicio && <p className="pn-fraco">A contagem começou em {dataBR(l.inicio)}. Antes disso não há números.</p>;
    const linha = (href: string, nome: string, exib: number, cliq: number, env?: string) => (
      <li key={href}><a href={href}><b>{nome}</b><span>{vz(exib, 'exibição', 'exibições')} e {vz(cliq, 'clique', 'cliques')}</span><span>{env ? `Enviado em ${dataBR(env)}` : 'Ainda não enviado'}</span><i>Abrir</i></a></li>
    );
    return (
      <>
        <div className="pn-cab"><h1>Relatórios</h1></div>
        <Filtros campanhas={[]} inicial={{ anunciante: '', campanha: '', de, ate }} hoje={hoje} />
        {nota}
        {l.sem_devolutiva.length > 0 && (
          <div className="pn-nota"><p>Terminaram e ainda não tiveram devolutiva:</p>
            <ul className="pn-lista">{l.sem_devolutiva.map((c: any) => <li key={c.id}><a href={P(`/relatorios?anunciante=${c.anunciante_id}&campanha=${c.id}&de=${c.inicio}&ate=${c.fim}`)}>{c.anunciante}: {c.nome}</a>, terminou em {dataBR(c.fim)}.</li>)}</ul></div>
        )}
        <section className="pn-caixa"><h2>Anunciantes</h2><ul className="pn-quais">{l.anunciantes.map((a: any) => linha(P(`/relatorios?anunciante=${a.id}&${datas}`), a.nome, +a.exib, +a.cliq, l.enviados_a?.[a.id]))}</ul></section>
        <section className="pn-caixa"><h2>Parceiros</h2><ul className="pn-quais">{l.apoiadores.filter((a: any) => +a.ativo || +a.exib).map((a: any) => linha(P(`/relatorios?apoiador=${a.id}&${datas}`), a.nome, +a.exib, +a.cliq, l.enviados_p?.[a.id]))}</ul></section>
        <section className="pn-caixa"><h2>Todos os anunciantes juntos</h2><Numeros s={soma(l.total)} /></section>
      </>
    );
  }
  const r: Rel = d.rel, t = soma(r.total), frases = resumo(r), nota = r.inicio && de < r.inicio && <p className="pn-fraco">A contagem começou em {dataBR(r.inicio)}. Antes disso não há números.</p>;
  if (r.tipo === 'apoiador') {
    return (
      <>
        <div className="pn-cab"><a className="pn-volta" href={P('/relatorios')}>Relatórios</a><h1>{r.alvo.nome}</h1><p>Parceiro</p></div>
        <section className="pn-caixa"><h2>De quando?</h2><Filtros campanhas={[]} inicial={{ anunciante: '', campanha: '', apoiador: String(ap), de, ate }} hoje={ate} />{nota}</section>
        <section className="pn-caixa">
          <h2>{dataBR(de)} a {dataBR(ate)}</h2>
          {frases.length > 0 && <p>{frases.join(' ')}</p>}
          <Numeros s={t} oque="o logo" />
          <Mandar rel={r} texto={mensagem(r)} tipo="apoiador" alvo={ap} de={de} ate={ate} detalhes={false} />
        </section>
        {t.exib || t.cliq ? <details className="pn-caixa pn-mais"><summary>Ver os números em detalhe</summary><Graficos r={r} /><Tabela titulo="Por aparelho" col="Aparelho" linhas={r.por_aparelho.map((l: any) => ({ ...soma(l), k: l.disp, nome: APARELHO[l.disp] }))} /></details> : <SemNumeros />}
        <Enviados l={r.envios} />
      </>
    );
  }
  const m = d.m as Midia;
  const minhas = m.campanhas.filter((c) => c.anunciante_id === an), camp = minhas.find((c) => c.id === cp);
  const pecas = (r.pecas || []).filter((p: any) => !cp || +p.campanha_id === cp);
  const lugares = minhas.filter((c) => c.estado === 'no ar').flatMap((c) => c.pecas.filter((p) => p.situacao === 'ativa').flatMap((p) => p.posicoes.map((pos) => ({ href: `${POSICOES[pos].pagina}?banner=${p.id}`, nome: POSICOES[pos].nome, pos }))));
  const unicos = [...new Map(lugares.map((l) => [l.pos, l])).values()].slice(0, 10);
  return (
    <>
      <div className="pn-cab"><a className="pn-volta" href={P('/relatorios')}>Relatórios</a><h1>{r.alvo.nome}</h1></div>
      <section className="pn-caixa"><h2>De quando?</h2><Filtros campanhas={minhas.map((c) => ({ id: c.id, nome: c.nome }))} inicial={{ anunciante: String(an), campanha: camp ? String(camp.id) : '', de, ate }} hoje={m.hoje} />{nota}</section>
      <section className="pn-caixa">
        <h2>{dataBR(de)} a {dataBR(ate)}</h2>
        {frases.length > 0 && <p>{frases.join(' ')}</p>}
        <Numeros s={t} />
        <Mandar rel={r} texto={mensagem(r)} tipo="anunciante" alvo={an} de={de} ate={ate} pecas={pecas} prints={r.prints || []} />
      </section>
      <section className="pn-caixa"><h2>Prints do banner no portal</h2><Prints anunciante={an} lugares={unicos} lista={r.prints || []} /></section>
      {t.exib || t.cliq ? (
        <details className="pn-caixa pn-mais">
          <summary>Ver os números em detalhe</summary>
          <Graficos r={r} />
          <div className="pn-2 pn-2--a">
            <Tabela titulo="Por lugar do portal" col="Lugar" linhas={(r.por_posicao || []).map((l: any) => ({ ...soma(l), k: l.pos, nome: POSICOES[l.pos as Posicao]?.nome || l.pos }))} />
            <Tabela titulo="Por banner" col="Banner" linhas={(r.por_peca || []).map((l: any) => ({ ...soma(l), k: l.id, nome: l.nome }))} />
            {!camp && <Tabela titulo="Por campanha" col="Campanha" linhas={(r.por_campanha || []).map((l: any) => ({ ...soma(l), k: l.id, nome: <a href={P(`/banners/${l.id}`)}>{l.nome}</a> }))} />}
            <Tabela titulo="Por aparelho" col="Aparelho" linhas={r.por_aparelho.map((l: any) => ({ ...soma(l), k: l.disp, nome: APARELHO[l.disp] }))} />
          </div>
        </details>
      ) : <SemNumeros />}
      <Enviados l={r.envios} />
    </>
  );
}

/* ── Pessoas ── */
export function Pessoas({ eu }: { eu: Eu }) {
  const [d, erro] = useDados(() => api('equipe'));
  if (!d) return <Espera erro={erro} />;
  return (
    <>
      <div className="pn-cab"><h1>Pessoas</h1></div>
      <Acessos eu={eu.id} lista={d.usuarios} />
    </>
  );
}

/* ── Matérias ── */
const ABAS: [string, string][] = [['todas', 'Todas'], ['publicadas', 'No portal'], ['rascunhos', 'Rascunhos'], ['agendadas', 'Agendadas'], ['exemplos', 'Exemplo do Lovable'], ['lixeira', 'Lixeira']];
const cor = (n: number | null) => (n === null || n === undefined ? 'neutro' : n <= 40 ? 'ruim' : n <= 70 ? 'medio' : 'bom');
const Luz = ({ n, nome }: { n: number | null; nome: string }) => <span><i className={`ed-luz ed-luz--${cor(n)}`} role="img" aria-label={`${nome}: ${n ?? 'sem análise'}`} />{nome}</span>;
export function Materias() {
  const q = params(), ver = q.filtro || 'todas', busca = q.q || '';
  const [d, erro] = useDados(() => api('artigos', { filtro: ver, q: busca }), [ver, busca]);
  if (!d) return <Espera erro={erro} />;
  const href = (m: Record<string, string>) => P('/materias?') + new URLSearchParams(Object.entries({ filtro: ver === 'todas' ? '' : ver, q: busca, ...m }).filter(([, v]) => v)).toString();
  const agora = d.agora;
  const dia = (iso: string | null) => (iso ? dataBR(iso.slice(0, 10)) : '');
  return (
    <>
      <div className="pn-cab"><h1>Matérias</h1><a className="pn-link1" href={P('/editorias')}>Editorias e autores</a><a className="pn-b pn-b--ok" href={P('/materias/nova')}>Escrever matéria</a></div>
      <nav className="pn-fichas" aria-label="Filtrar">
        {ABAS.map(([k, n]) => { const c = d.contagem[k] || 0; return c || k === 'todas' ? <a key={k} href={href({ filtro: k === 'todas' ? '' : k })} aria-current={ver === k ? 'page' : undefined}>{n} ({num(c)})</a> : null; })}
      </nav>
      <form className="pn-busca" role="search" onSubmit={(e) => { e.preventDefault(); location.assign(href({ q: String(new FormData(e.currentTarget).get('q') || '') })); }}>
        <input className="pn-campo" type="search" name="q" defaultValue={busca} placeholder="Buscar pelo título" aria-label="Buscar matéria" />
        <button className="pn-b">Buscar</button>
      </form>
      {ver === 'exemplos' && <p className="pn-nota">Estas matérias vieram do conteúdo de exemplo criado no Lovable (datas em série, autores e números que ninguém confirmou). Abra cada uma e decida se fica, se muda ou se vai para a lixeira.</p>}
      <section className="pn-caixa">
        {d.artigos.length ? (
          <ul className="pn-arts">
            {d.artigos.map((a: any) => (
              <li key={a.id}>
                <a href={P(`/materias/${a.id}`)}>
                  {a.capa ? <img src={a.capa} alt="" loading="lazy" /> : <i className="pn-arts__s" />}
                  <span className="pn-arts__t"><b>{a.titulo}</b><span>{[a.autor, a.cat].filter(Boolean).join(', ')}</span></span>
                  <span className="pn-arts__d">{a.estado === 'publicado' ? (a.publicado_em > agora ? `Agendada: ${dia(a.publicado_em)} ${a.publicado_em.slice(11, 16)}` : dia(a.publicado_em)) : a.estado === 'rascunho' ? `Rascunho de ${dia(a.atualizado_em)}` : 'Na lixeira'}</span>
                  <span className="pn-arts__n"><Luz n={a.seo_nota === null ? null : +a.seo_nota} nome="SEO" /><Luz n={a.leitura_nota === null ? null : +a.leitura_nota} nome="Leitura" /></span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="pn-vazio">Nenhuma matéria encontrada.</p>}
      </section>
      <p className="pn-fraco">Cinza: a matéria ainda não passou pela análise. Ela é feita sempre que a matéria é salva.</p>
    </>
  );
}
