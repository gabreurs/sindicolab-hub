// "Colocar um banner no portal", em cinco passos (painel da UC).
import { useEffect, useRef, useState } from 'react';
import { FORMATOS, formatoDaArte, POSICOES, type Posicao } from './posicoes';
import { Detalhes, lerImagem, Medidas, type Item, type Tema } from './Banner';
import type { Quem } from './campanhas';
import { enviar, enviarBanner, P } from './enviar';
import { corpoCampanha, QuandoComo, type DadosForm } from './FormCampanha';

const br = (d: string) => d.split('-').reverse().join('/');
const PASSOS = ['De quem é o banner?', 'Envie a imagem', 'Onde ele aparece?', 'Quando e como?', 'Confira e publique'];

export function NovoBanner({ anunciantes, temas, quem, hoje, nomePadrao }: { anunciantes: string[]; temas: Tema[]; quem: Quem; hoje: string; nomePadrao: string }) {
  const [passo, setPasso] = useState(1);
  const [d, setD] = useState<DadosForm>({ anunciante: '', nome: nomePadrao, inicio: hoje, fim: '', venda: 'rotativa', situacao: 'ativa' });
  const [novo, setNovo] = useState(!anunciantes.length);
  const [itens, setItens] = useState<Item[]>([]);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const [sobre, setSobre] = useState(false);
  const feito = useRef<{ id: number; enviados: string[] } | null>(null);
  const p = <K extends keyof DadosForm>(k: K, v: DadosForm[K]) => setD((a) => ({ ...a, [k]: v }));
  const ir = (n: number) => (setErro(''), setPasso(n));
  const antes = useRef(1);
  useEffect(() => {
    if (antes.current === passo) return;
    antes.current = passo;
    const t = document.querySelector<HTMLElement>('.pn-passo.is-aberto h2');
    t?.focus({ preventScroll: true });
    t?.closest('section')?.scrollIntoView({ block: 'start' });
  }, [passo]);
  const muda = (chave: string, m: Partial<Item>) => (setErro(''), setItens((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x))));

  async function receber(fs: FileList | null) {
    setErro('');
    const erros: string[] = [], bons: Item[] = [];
    for (const f of Array.from(fs || [])) {
      try {
        const r = await lerImagem(f), usados = [...itens, ...bons].filter((x) => formatoDaArte(x.w, x.h) === r.formato).length;
        const ultimo = [...itens, ...bons].at(-1);
        bons.push({ chave: crypto.randomUUID(), f, url: r.url, w: r.w, h: r.h, nome: FORMATOS[r.formato].nome + (usados ? ` ${usados + 1}` : ''), link: ultimo?.link || '', pos: [], temas: [] });
      } catch (x) { erros.push((x as Error).message); }
    }
    setItens((l) => [...l, ...bons]);
    if (erros.length) setErro(erros.join(' '));
  }
  function seguir() {
    if (passo === 1 && d.anunciante.trim().length < 2) return setErro('Escolha ou escreva o nome do anunciante.');
    if (passo === 2 && !itens.length) return setErro('Envie pelo menos uma imagem.');
    if (passo === 3) {
      const k = itens.findIndex((x) => !x.pos.length);
      if (k >= 0) return setErro(itens.length > 1 ? `Marque pelo menos um lugar para o banner ${k + 1}.` : 'Marque pelo menos um lugar.');
    }
    if (passo === 4 && !d.nome.trim()) return setErro('Dê um nome para a campanha.');
    ir(passo + 1);
  }
  async function publicar() {
    setErro(''); setIndo(true);
    try {
      // fica fora do ar até todas as imagens subirem: nada aparece pela metade
      if (!feito.current) feito.current = { id: Number((await enviar('campanhas', { ...corpoCampanha(d), situacao: 'pausada' })).id), enviados: [] };
      const c = feito.current;
      for (const x of itens) {
        if (c.enviados.includes(x.chave)) continue;
        await enviarBanner(x, { campanha: c.id });
        c.enviados.push(x.chave);
      }
      await enviar(`campanhas/${c.id}`, { ...corpoCampanha(d), situacao: 'ativa' });
      location.href = P(`/banners/${c.id}?ok=${d.inicio > hoje ? 'agendado' : 'publicado'}`);
    } catch (x) { setErro((x as Error).message); setIndo(false); }
  }
  const lugares = [...new Set(itens.flatMap((x) => x.pos))];
  const saem = d.venda === 'exclusiva' ? lugares.map((q) => [q, [...new Set((quem[q] || []).map((x) => x.nome))]] as [Posicao, string[]]).filter(([, l]) => l.length) : [];
  const resumo = [
    d.anunciante,
    itens.length === 1 ? '1 imagem' : `${itens.length} imagens`,
    lugares.length === 1 ? POSICOES[lugares[0]].nome : `${lugares.length} lugares`,
    `${d.inicio > hoje ? `Entra em ${br(d.inicio)}` : 'Entra hoje'}, ${d.fim ? `sai em ${br(d.fim)}` : 'sem data para sair'}`,
  ];
  return (
    <div className="pn-passos">
      {PASSOS.map((t, k) => {
        const n = k + 1, aberto = n === passo, pronto = n < passo;
        return (
          <section key={t} className={`pn-caixa pn-passo${aberto ? ' is-aberto' : ''}${pronto ? ' is-pronto' : ''}`} aria-current={aberto ? 'step' : undefined}>
            <header>
              <i>{pronto ? '✓' : n}</i>
              <h2 tabIndex={-1}>{t}</h2>
              {pronto && <span>{resumo[k]}</span>}
              {pronto && !indo && <button type="button" className="pn-link1" onClick={() => ir(n)}>Mudar</button>}
            </header>
            {aberto && (
              <div className="pn-passo__c">
                {n === 1 && (
                  <>
                    <div className="pn-fichas">
                      {anunciantes.map((a) => <button type="button" key={a} aria-pressed={!novo && d.anunciante === a} onClick={() => (setNovo(false), p('anunciante', a), setErro(''))}>{a}</button>)}
                      <button type="button" aria-pressed={novo} onClick={() => (setNovo(true), p('anunciante', ''))}>Outro anunciante</button>
                    </div>
                    {novo && <label className="pn-c"><span>Nome do anunciante</span><input value={d.anunciante} onChange={(e) => p('anunciante', e.target.value)} maxLength={80} autoFocus /></label>}
                  </>
                )}
                {n === 2 && (
                  <>
                    {itens.length > 0 && (
                      <ul className="pn-envios">
                        {itens.map((x) => (
                          <li key={x.chave}>
                            <img src={x.url} alt="" style={{ aspectRatio: `${x.w} / ${x.h}` }} />
                            <span>{FORMATOS[formatoDaArte(x.w, x.h)!].nome}, {x.w} × {x.h} px{x.f!.size > 500 * 1024 ? `. Pesa ${Math.round(x.f!.size / 1024)} KB, acima do ideal para celular (500 KB)` : ''}</span>
                            <button type="button" className="pn-link1" onClick={() => setItens((l) => l.filter((y) => y.chave !== x.chave))}>Remover</button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <label className={`pn-solte${sobre ? ' is-sobre' : ''}`} onDragOver={(e) => (e.preventDefault(), setSobre(true))} onDragLeave={() => setSobre(false)} onDrop={(e) => (e.preventDefault(), setSobre(false), receber(e.dataTransfer.files))}>
                      <span className="pn-b">{itens.length ? 'Enviar mais uma imagem' : 'Escolher imagem'}</span>
                      <span>ou arraste o arquivo para cá. PNG, JPG, GIF ou WebP, até 3 MB.</span>
                      <input type="file" multiple accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => { receber(e.target.files); e.target.value = ''; }} />
                    </label>
                    <div className="pn-dica"><p>Medidas que o portal aceita:</p><Medidas /></div>
                  </>
                )}
                {n === 3 && itens.map((x, j) => (
                  <div className="pn-item" key={x.chave}>
                    {itens.length > 1 && <h3>Banner {j + 1}</h3>}
                    <img src={x.url} alt="" style={{ aspectRatio: `${x.w} / ${x.h}` }} />
                    <Detalhes v={x} muda={(m) => muda(x.chave, m)} temas={temas} quem={quem} />
                  </div>
                ))}
                {n === 4 && (
                  <div className="pn-form">
                    <QuandoComo d={d} p={p} hoje={hoje} nova />
                    <label className="pn-c"><span>Nome da campanha, para você achar depois</span><input value={d.nome} onChange={(e) => p('nome', e.target.value)} maxLength={80} /></label>
                  </div>
                )}
                {n === 5 && (
                  <>
                    <ul className="pn-confere">
                      {itens.map((x) => (
                        <li key={x.chave}>
                          <img src={x.url} alt="" style={{ aspectRatio: `${x.w} / ${x.h}` }} />
                          <div>
                            <p>{x.pos.map((q) => POSICOES[q].nome).join('; ')}</p>
                            <p>{x.temas.length ? `Só nas editorias: ${x.temas.map((t) => temas.find((y) => y.slug === t)?.nome).join(', ')}` : null}</p>
                            <p>{x.link ? `Ao clicar, abre ${x.link}` : 'Sem link: o banner aparece, mas não leva a lugar nenhum'}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {saem.length > 0 && <div className="pn-nota">{saem.map(([q, l]) => <p key={q}>{l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]} {l.length > 1 ? 'deixam' : 'deixa'} de aparecer em: {POSICOES[q].nome}.</p>)}</div>}
                  </>
                )}
                {erro && <p className="pn-erro" role="alert">{erro}</p>}
                <div className="pn-pe">
                  {n < 5 ? <button type="button" className="pn-b pn-b--ok" onClick={seguir}>Continuar</button> : <button type="button" className="pn-b pn-b--ok" disabled={indo} onClick={publicar}>{indo ? 'Enviando...' : d.inicio > hoje ? `Agendar para ${br(d.inicio)}` : 'Colocar no portal'}</button>}
                  {n > 1 && !indo && <button type="button" className="pn-link1" onClick={() => ir(n - 1)}>Voltar</button>}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
