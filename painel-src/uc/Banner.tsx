// Banner (painel da UC): ler a imagem, medidas aceitas, onde aparece e a miniatura de qualquer tipo de peça.
import { useState } from 'react';
import { FORMATOS, formatoDaArte, POSICOES, posicoesDaArte, type Formato, type Posicao } from './posicoes';
import type { Peca, Quem } from './campanhas';
import { Mapa } from './pecas';

export type Tema = { slug: string; nome: string };
export type Item = { chave: string; f: File | null; url: string; w: number; h: number; nome: string; link: string; pos: Posicao[]; temas: string[] };

export const MAX = 3 * 1024 * 1024;
export const alterna = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);

/** Abre a imagem e confere se ela serve em algum lugar do portal. */
export function lerImagem(f: File) {
  return new Promise<{ f: File; url: string; w: number; h: number; formato: Formato }>((ok, erro) => {
    if (f.size > MAX) return erro(new Error(`${f.name}: passa de 3 MB. Peça uma versão mais leve.`));
    const url = URL.createObjectURL(f), i = new Image();
    i.onload = () => {
      const formato = formatoDaArte(i.naturalWidth, i.naturalHeight);
      if (!formato) return erro(new Error(`${f.name}: tem ${i.naturalWidth} × ${i.naturalHeight} px e não cabe em nenhum lugar do portal. Peça a imagem em uma das medidas abaixo.`));
      ok({ f, url, w: i.naturalWidth, h: i.naturalHeight, formato });
    };
    i.onerror = () => erro(new Error(`${f.name}: não é uma imagem. Use PNG, JPG, GIF ou WebP.`));
    i.src = url;
  });
}

/** As medidas, desenhadas na proporção. */
export function Medidas() {
  return (
    <ul className="pn-medidas">
      {(Object.keys(FORMATOS) as Formato[]).map((k) => (
        <li key={k}>
          <i style={{ aspectRatio: `${FORMATOS[k].w} / ${FORMATOS[k].h}`, width: k === 'retangulo' ? 64 : 108 }} />
          <span>{FORMATOS[k].nome}</span>
          <span>{FORMATOS[k].w} × {FORMATOS[k].h} px</span>
        </li>
      ))}
    </ul>
  );
}

/** Miniatura de uma peça: imagem, peça montada (patrocinador sem arte) ou bloco do Google AdSense. */
export function Arte({ p, alt = '' }: { p: Peca; alt?: string }) {
  const f = POSICOES[p.posicoes[0]]?.formato || 'super';
  const w = p.w || FORMATOS[f].w, h = p.h || FORMATOS[f].h;
  if (p.tipo === 'imagem') return <img src={p.arte} alt={alt} loading="lazy" style={{ aspectRatio: `${w} / ${h}` }} />;
  if (p.tipo === 'adsense') return <span className="pn-peca pn-peca--gads" style={{ aspectRatio: `${w} / ${h}` }}>Google AdSense<small>bloco {String(p.arte)}</small></span>;
  const s = p.arte || {};
  return (
    <span className={`pn-peca pn-peca--comp pc--${s.tema || 'base'}${w / h > 3 ? ' pn-peca--larga' : ''}`} style={{ aspectRatio: `${w} / ${h}` }}>
      {s.logo && <img src={s.logo} alt="" />}<b>{s.titulo}</b>
    </span>
  );
}

/** Para onde leva, em que lugares aparece e, se quiser, em que assuntos. */
export function Detalhes({ v, muda, temas, quem, eu }: { v: Item; muda: (m: Partial<Item>) => void; temas: Tema[]; quem: Quem; eu?: number }) {
  const cabem = v.w ? posicoesDaArte(v.w, v.h) : (Object.keys(POSICOES) as Posicao[]).filter((p) => v.pos.length === 0 || POSICOES[p].formato === POSICOES[v.pos[0]].formato);
  const grupos = [...new Set(cabem.map((p) => POSICOES[p].grupo))];
  const usaTemas = v.pos.some((p) => POSICOES[p].temas);
  const [mais, setMais] = useState(v.temas.length > 0);
  return (
    <div className="pn-det">
      <label className="pn-c">
        <span>Que página abre quando a pessoa clica?</span>
        <input value={v.link} onChange={(e) => muda({ link: e.target.value })} placeholder="https://www.sitedoanunciante.com.br" inputMode="url" maxLength={600} />
      </label>
      <fieldset className="pn-lug">
        <legend>Onde este banner aparece? Marque um ou mais lugares.</legend>
        {grupos.map((g) => (
          <div key={g}>
            <p>{g}</p>
            <div className="pn-lug__l">
              {cabem.filter((p) => POSICOES[p].grupo === g).map((p) => {
                const l = (quem[p] || []).filter((x) => x.id !== eu).map((x) => x.nome);
                return (
                  <label key={p}>
                    <input type="checkbox" checked={v.pos.includes(p)} onChange={() => muda({ pos: alterna(v.pos, p) })} />
                    <Mapa pos={p} />
                    <span>{POSICOES[p].curto}</span>
                    <small>{l.length ? `Hoje: ${[...new Set(l)].join(', ')}` : 'Livre'}</small>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </fieldset>
      {usaTemas && (
        <div className="pn-temas">
          <label className="pn-chk">
            <input type="checkbox" checked={mais} onChange={(e) => { setMais(e.target.checked); if (!e.target.checked) muda({ temas: [] }); }} />
            <span>Mostrar só em páginas de algumas editorias</span>
          </label>
          {mais && <div className="pn-temas__l">{temas.map((t) => <label className="pn-chk" key={t.slug}><input type="checkbox" checked={v.temas.includes(t.slug)} onChange={() => muda({ temas: alterna(v.temas, t.slug) })} /><span>{t.nome}</span></label>)}</div>}
        </div>
      )}
    </div>
  );
}
