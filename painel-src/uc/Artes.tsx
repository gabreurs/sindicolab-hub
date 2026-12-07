// Banners de uma campanha: ver, editar, trocar a imagem, tirar do ar e adicionar (painel da UC).
import { useState } from 'react';
import { FORMATOS, POSICOES, posicoesDaArte } from './posicoes';
import { Arte, Detalhes, lerImagem, Medidas, type Item, type Tema } from './Banner';
import type { Peca, Quem } from './campanhas';
import { enviarBanner, P } from './enviar';

function Editor({ campanha, peca, temas, quem, fim }: { campanha: number; peca?: Peca; temas: Tema[]; quem: Quem; fim?: () => void }) {
  const img = !peca || peca.tipo === 'imagem';
  const [v, setV] = useState<Item>({ chave: 'x', f: null, url: img ? peca?.arte || '' : '', w: img ? peca?.w || 0 : 0, h: img ? peca?.h || 0 : 0, nome: peca?.nome || '', link: peca?.link || '', pos: peca?.posicoes || [], temas: peca?.temas || [] });
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const muda = (m: Partial<Item>) => setV((a) => ({ ...a, ...m }));
  async function escolher(f?: File) {
    if (!f) return;
    setErro('');
    try {
      const r = await lerImagem(f), l = posicoesDaArte(r.w, r.h);
      setV((a) => ({ ...a, f, url: r.url, w: r.w, h: r.h, nome: a.nome || FORMATOS[r.formato].nome, pos: a.pos.filter((p) => l.includes(p)) }));
    } catch (x) { setErro((x as Error).message); }
  }
  async function salvar(situacao: string = peca?.situacao || 'ativa') {
    setErro('');
    if (img && !v.url) return setErro('Escolha a imagem do banner.');
    if (situacao === 'ativa' && !v.pos.length) return setErro('Marque pelo menos um lugar.');
    setIndo(true);
    try {
      const semTema = !v.pos.some((p) => POSICOES[p].temas);
      await enviarBanner({ ...v, temas: semTema ? [] : v.temas }, peca ? { banner: peca.id } : { campanha }, situacao);
      location.assign(P(`/banners/${campanha}?ok=${situacao === 'removida' ? 'removido' : 'salvo'}`));
    } catch (x) { setErro((x as Error).message); setIndo(false); }
  }
  return (
    <div className="pn-ed">
      {!img && peca ? <Arte p={peca} /> : v.url ? <img className="pn-ed__img" src={v.url} alt="" style={{ aspectRatio: `${v.w} / ${v.h}` }} /> : <div className="pn-dica"><p>Medidas que o portal aceita:</p><Medidas /></div>}
      {img && (
        <label className="pn-b">
          {v.url ? 'Trocar a imagem' : 'Escolher imagem'}
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => escolher(e.target.files?.[0])} className="pn-so" />
        </label>
      )}
      {(v.w > 0 || !img) && <Detalhes v={v} muda={muda} temas={temas} quem={quem} eu={campanha} />}
      {(v.w > 0 || !img) && <label className="pn-c"><span>Nome do banner, para o relatório</span><input value={v.nome} onChange={(e) => muda({ nome: e.target.value })} maxLength={80} /></label>}
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      <div className="pn-pe">
        <button type="button" className="pn-b pn-b--ok" disabled={indo} onClick={() => salvar()}>{peca ? 'Salvar mudanças' : 'Adicionar banner'}</button>
        {fim && <button type="button" className="pn-link1" onClick={fim}>Cancelar</button>}
        {peca && <button type="button" className="pn-link1 pn-link1--sai" disabled={indo} onClick={() => confirm('Tirar este banner da campanha? Ele sai do portal. Os números dele continuam nos relatórios.') && salvar('removida')}>Remover banner</button>}
      </div>
    </div>
  );
}

export function Artes({ campanha, pecas, temas, quem }: { campanha: number; pecas: Peca[]; temas: Tema[]; quem: Quem }) {
  const [abre, setAbre] = useState<number | 'nova' | null>(pecas.length ? null : 'nova');
  const [erro, setErro] = useState('');
  const nomeTema = (t: string) => temas.find((x) => x.slug === t)?.nome || t;
  async function alternar(p: Peca) {
    setErro('');
    try {
      await enviarBanner({ f: null, nome: p.nome, link: p.link || '', pos: p.posicoes, temas: p.temas }, { banner: p.id }, p.situacao === 'pausada' ? 'ativa' : 'pausada');
      location.assign(P(`/banners/${campanha}?ok=salvo`));
    } catch (x) { setErro((x as Error).message); }
  }
  return (
    <div className="pn-artes">
      {pecas.map((p) => abre === p.id ? <Editor key={p.id} campanha={campanha} peca={p} temas={temas} quem={quem} fim={() => setAbre(null)} /> : (
        <article className="pn-arte" key={p.id}>
          <Arte p={p} alt={p.nome} />
          <div>
            {p.situacao === 'pausada' && <span className="pn-selo pn-selo--pausada">Fora do ar</span>}
            <p>{p.posicoes.map((x) => POSICOES[x].nome).join('; ') || 'Nenhum lugar marcado'}</p>
            {p.temas.length > 0 && <p>Só nas editorias: {p.temas.map(nomeTema).join(', ')}</p>}
            <p className="pn-arte__l">{p.link ? <>Abre <a href={p.link} target="_blank" rel="noreferrer">{p.link.replace(/^https?:\/\/(www\.)?/, '').split('?')[0]}</a></> : 'Sem link'}</p>
          </div>
          <div className="pn-arte__b">
            <button type="button" className="pn-b" onClick={() => setAbre(p.id)}>Editar</button>
            {pecas.length > 1 && <button type="button" className="pn-link1" onClick={() => alternar(p)}>{p.situacao === 'pausada' ? 'Colocar no ar' : 'Tirar do ar'}</button>}
          </div>
        </article>
      ))}
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      {abre === 'nova' ? <Editor campanha={campanha} temas={temas} quem={quem} fim={pecas.length ? () => setAbre(null) : undefined} /> : <button type="button" className="pn-b" onClick={() => setAbre('nova')}>Adicionar outro banner</button>}
    </div>
  );
}
