// Copiado do portal da Universidade Condominial (Studio Marqo), só com o domínio trocado.
// Análise de SEO e de leitura, nos mesmos critérios e faixas que o mercado usa (Yoast), para português.
import { ler, type Lido } from "./html";
import { flesch, frases, norma, palavras, passiva, raiz, semAcento, slugDe, temTransicao, VAZIAS } from "./pt";

export type Cor = "ruim" | "medio" | "bom" | "neutro";
export type Marca = { tipo: "frase" | "termo"; trechos: string[] };
export type Item = { id: string; cor: Cor; nota: number; texto: string; como?: string; marca?: Marca };
export type Resultado = { nota: number | null; cor: Cor; itens: Item[] };
export type Entrada = {
  titulo: string; // H1
  corpo: string;
  slug: string;
  seoTitulo: string; // como sai no Google, já completo
  desc: string;
  frase: string;
  sinonimos: string[];
  pilar: boolean;
  imagem: { alt: string } | null;
  usadas?: string[]; // títulos de outros artigos com a mesma frase-chave
};

export const corDe = (n: number): Cor => (n <= 0 && n > -0.5 ? "neutro" : n <= 4 ? "ruim" : n <= 7 ? "medio" : "bom");
const corTotal = (n: number): Cor => (n <= 40 ? "ruim" : n <= 70 ? "medio" : "bom");
const pl = (n: number, um: string, v: string) => `${n} ${n === 1 ? um : v}`;
const pct = (n: number) => `${Math.round(n * 10) / 10}%`.replace(".", ",");

/* ── largura do título, em pixels, na fonte do Google (Arial 20 px) ── */
const LARG: Record<string, number> = { i: 4.4, j: 4.4, l: 4.4, I: 5.6, t: 5.6, f: 5.6, r: 6.7, " ": 5.6, ".": 5.6, ",": 5.6, ":": 5.6, ";": 5.6, "!": 5.6, "'": 3.8, "|": 5.2, "-": 6.7, "·": 6.7, "(": 6.7, ")": 6.7, c: 10, k: 10, s: 10, v: 10, x: 10, y: 10, z: 10, J: 10, m: 16.7, w: 14.4, M: 16.7, W: 18.9, "—": 20, "–": 11.1, "@": 20.3, "%": 17.8, "&": 13.3 };
export const larguraTitulo = (t: string) => Math.round([...semAcento(t)].reduce((s, c) => s + (LARG[c] ?? (/[A-Z]/.test(c) ? (/[AEBKPSVXY]/.test(c) ? 13.3 : /[CDHNRU]/.test(c) ? 14.4 : /[GOQ]/.test(c) ? 15.6 : 12.2) : 11.1)), 0));

/* ── frase-chave ── */
export type Chave = { bruta: string; exata: boolean; termos: string[]; raizes: string[] };
export function chave(f: string): Chave {
  const t = f.trim(), exata = /^["“].+["”]$/.test(t), bruta = t.replace(/^["“]|["”]$/g, "").trim();
  const todas = palavras(bruta).flatMap((w) => w.split("-")).filter(Boolean), cont = todas.filter((w) => !VAZIAS.has(norma(w)));
  const termos = exata || !cont.length ? todas : cont;
  return { bruta, exata, termos, raizes: [...new Set(termos.map(raiz))] };
}
/** Quantas vezes a frase-chave aparece na frase (todas as palavras de conteúdo, em qualquer ordem). */
export function vezes(fr: string, k: Chave) {
  if (!k.raizes.length) return 0;
  if (k.exata) return norma(fr).split(norma(k.bruta)).length - 1;
  const n = new Map<string, number>();
  for (const w of palavras(fr)) {
    const r = raiz(w);
    n.set(r, (n.get(r) || 0) + 1);
    // "segurança-patrimonial": conta também as partes
    if (w.includes("-")) for (const p of w.split("-")) n.set(raiz(p), (n.get(raiz(p)) || 0) + 1);
  }
  return Math.min(...k.raizes.map((r) => n.get(r) || 0));
}
const parte = (t: string, k: Chave) => {
  const s = new Set(palavras(t).flatMap((w) => [w, ...w.split("-")]).map(raiz));
  return k.raizes.length ? k.raizes.filter((r) => s.has(r)).length / k.raizes.length : 0;
};
const tudo = (t: string, ks: Chave[]) => ks.some((k) => (k.exata ? norma(t).includes(norma(k.bruta)) : parte(t, k) === 1));

/* ── texto preparado uma vez ── */
export type Texto = { lido: Lido; paragrafos: string[]; frases: string[]; n: number; secoes: { titulo: string | null; n: number }[]; subs: string[] };
export function preparar(corpo: string): Texto {
  const lido = ler(corpo);
  const corridos = lido.blocos.filter((b) => b.tag !== "cap");
  const paragrafos = lido.blocos.filter((b) => b.tag === "p" || b.tag === "quote").map((b) => b.texto);
  const fr = corridos.flatMap((b) => frases(b.texto));
  const n = corridos.reduce((s, b) => s + palavras(b.texto).length, 0);
  const secoes: Texto["secoes"] = [{ titulo: null, n: 0 }];
  for (const b of corridos) {
    if (/^h[2-4]$/.test(b.tag)) secoes.push({ titulo: b.texto, n: 0 });
    else secoes[secoes.length - 1].n += palavras(b.texto).length;
  }
  return { lido, paragrafos, frases: fr, n, secoes, subs: lido.blocos.filter((b) => b.tag === "h2" || b.tag === "h3").map((b) => b.texto) };
}
const interno = (h: string) => /^\/(?!\/)/.test(h) || /^https?:\/\/(?:www\.)?sindicolab\.com\.br/i.test(h);
const externo = (h: string) => /^https?:\/\//i.test(h) && !interno(h);

/* ── SEO ── */
export function seo(e: Entrada, t = preparar(e.corpo)): Resultado {
  const I: Item[] = [];
  const add = (id: string, nota: number, texto: string, como?: string, marca?: Marca) => I.push({ id, nota, cor: corDe(nota), texto, como, marca });
  const k = chave(e.frase), tem = k.raizes.length > 0 && !!k.bruta;
  const ks = [k, ...e.sinonimos.filter((s) => s.trim()).map(chave)];

  if (!tem) add("frase", -999, "Você ainda não definiu a frase-chave.", "Escreva a expressão que a pessoa digitaria no Google para achar este artigo. Sem ela, metade da análise não funciona.");
  else {
    const c = k.termos.length, soVazias = !palavras(k.bruta).some((w) => !VAZIAS.has(norma(w)));
    if (soVazias) add("frase", 0, "A frase-chave só tem palavras sem assunto.", "Inclua a palavra que diz do que se trata.");
    else if (c <= 4) add("frase", 9, "A frase-chave tem um bom tamanho.");
    else if (c <= 8) add("frase", 6, `A frase-chave tem ${c} palavras de conteúdo, um pouco mais que o ideal (4).`, "Deixe só o essencial.");
    else add("frase", 3, `A frase-chave tem ${c} palavras de conteúdo: está longa demais.`, "Fique em até 4 palavras de conteúdo.");

    const p1 = t.paragrafos[0] || "", f1 = frases(p1);
    if (f1.some((f) => tudo(f, ks))) add("intro", 9, "A frase-chave aparece no primeiro parágrafo.");
    else if (p1 && tudo(p1, ks)) add("intro", 6, "As palavras da frase-chave estão no primeiro parágrafo, mas em frases diferentes.", "Junte todas em uma frase só.");
    else add("intro", 3, "A frase-chave não aparece no primeiro parágrafo.", "Quem chega do Google precisa ver logo que a página é sobre isso.");

    const oc = t.frases.map((f) => [f, Math.max(...ks.map((x) => vezes(f, x)))] as const), total = oc.reduce((s, [, v]) => s + v, 0);
    const marca: Marca = { tipo: "termo", trechos: [...new Set(ks.flatMap((x) => x.termos))] };
    if (t.n >= 100) {
      // frase mais longa pede menos repetições
      const fator = 0.7 + k.termos.length / 3, min = Math.max(2, Math.ceil((t.n * 0.005) / fator)), max = Math.max(2, Math.floor((t.n * 0.035) / fator)), dens = (total * fator * 100) / t.n;
      if (total === 0) add("densidade", 4, "A frase-chave não aparece no texto.", `Para este tamanho, use pelo menos ${min} vezes.`);
      else if (total < min) add("densidade", 4, `A frase-chave aparece ${pl(total, "vez", "vezes")}, menos que o mínimo de ${min} para este tamanho.`, "Use a frase ou seus sinônimos em mais trechos, sem forçar.", marca);
      else if (dens > 4 && total > max) add("densidade", -50, `A frase-chave aparece ${total} vezes: muito acima do máximo de ${max}.`, "O Google trata isso como exagero. Troque parte por sinônimos.", marca);
      else if (total > max) add("densidade", -10, `A frase-chave aparece ${total} vezes, acima do máximo de ${max}.`, "Troque parte por sinônimos.", marca);
      else add("densidade", 9, `A frase-chave aparece ${pl(total, "vez", "vezes")}, uma boa quantidade.`, undefined, marca);

      // distribuição: em quantas fatias do texto o assunto aparece
      if (t.frases.length >= 15 && total) {
        const fatias = Math.min(10, Math.floor(t.frases.length / 3)), por = t.frases.length / fatias;
        const com = Array.from({ length: fatias }, (_, i) => oc.slice(Math.floor(i * por), Math.floor((i + 1) * por)).some(([f, v]) => v > 0 || parte(f, k) >= 0.5)).filter(Boolean).length / fatias;
        if (com >= 0.6) add("distribuicao", 9, "O assunto está bem distribuído pelo texto.");
        else if (com >= 0.4) add("distribuicao", 6, "O assunto some em alguns trechos.", "Retome a frase-chave ou sinônimos nas partes do meio e do fim.", marca);
        else add("distribuicao", 1, "O assunto aparece concentrado em poucos trechos.", "Espalhe a frase-chave e seus sinônimos pelo texto inteiro.", marca);
      }
    }

    if (e.desc.trim()) {
      const v = frases(e.desc).reduce((s, f) => s + Math.max(...ks.map((x) => vezes(f, x))), 0) || (tudo(e.desc, ks) ? 1 : 0);
      if (v >= 1 && v <= 2) add("desc-frase", 9, "A frase-chave está na descrição.");
      else if (v > 2) add("desc-frase", 3, `A frase-chave aparece ${v} vezes na descrição, mais que 2.`, "Deixe no máximo duas.");
      else add("desc-frase", 3, "A frase-chave não está na descrição.", "O Google deixa em negrito o que a pessoa buscou.");
    }

    if (t.n > 300 || t.subs.length) {
      const c2 = t.subs.filter((s) => ks.some((x) => parte(s, x) > 0.5)).length;
      if (!t.subs.length) {
        if (t.n > 300) add("subs-frase", 3, "Não há intertítulos com a frase-chave.", "Crie intertítulos e use a frase ou um sinônimo em alguns.");
      } else {
        const q = c2 / t.subs.length;
        if (c2 === 1 && t.subs.length === 1) add("subs-frase", 9, "O intertítulo reflete o assunto.");
        else if (q < 0.3) add("subs-frase", 3, `${pl(c2, "intertítulo fala", "intertítulos falam")} do assunto, de ${t.subs.length}.`, "Use a frase-chave ou sinônimos em pelo menos 30% deles.");
        else if (q > 0.75) add("subs-frase", 3, `${c2} de ${t.subs.length} intertítulos repetem a frase-chave.`, "Passou de 75%: parece forçado. Varie.");
        else add("subs-frase", 9, "Uma boa parte dos intertítulos reflete o assunto.");
      }
    }

    if (t.lido.links.some((l) => l.texto && !l.href.startsWith("#") && parte(l.texto, k) === 1 && palavras(l.texto).filter((w) => !VAZIAS.has(norma(w))).every((w) => k.raizes.includes(raiz(w))))) add("link-concorre", 2, "Há um link cujo texto é a própria frase-chave.", "Isso diz ao Google que a outra página é a melhor sobre o assunto. Mude o texto do link.");

    const ti = e.seoTitulo;
    const pos = norma(ti).replace(/^(?:a|o|as|os|um|uma)\s+/, "").indexOf(norma(k.bruta).replace(/^(?:a|o|as|os|um|uma)\s+/, ""));
    if (pos >= 0 && (pos === 0 || palavras(norma(ti).slice(0, norma(ti).indexOf(norma(k.bruta)))).every((w) => VAZIAS.has(w)))) add("titulo-frase", 9, "O título SEO começa com a frase-chave.");
    else if (pos >= 0) add("titulo-frase", 6, "O título SEO tem a frase-chave, mas não no começo.", "No começo ela pesa mais e não corre risco de ser cortada.");
    else if (parte(ti, k) === 1) add("titulo-frase", 6, "O título SEO tem as palavras da frase-chave, mas não juntas nessa ordem.", "Escreva a frase exatamente, de preferência no começo.");
    else add("titulo-frase", 2, "O título SEO não tem todas as palavras da frase-chave.", "Comece o título com ela.");

    const ps = parte(e.slug.replace(/-/g, " "), k);
    if (k.raizes.length <= 2 ? ps === 1 : ps > 0.5) add("slug", 9, "O endereço da página tem a frase-chave.");
    else add("slug", 6, "O endereço da página não tem a maior parte da frase-chave.", `Sugestão: ${slugDe(k.termos.join(" "))}`);

    if (e.usadas) {
      if (!e.usadas.length) add("usada", 9, "Nenhum outro artigo usa esta frase-chave.");
      else add("usada", e.usadas.length === 1 ? 6 : 1, `Esta frase-chave já é usada em: ${e.usadas.slice(0, 3).join("; ")}.`, "Dois artigos com a mesma frase disputam entre si no Google. Mude a frase ou atualize o artigo antigo.");
    }
  }

  if (tem && !I.some((i) => i.id === "link-concorre")) add("link-concorre", 8, "Nenhum link usa a frase-chave como texto.");

  // imagens (a de destaque conta)
  const imgs = [...(e.imagem ? [{ alt: e.imagem.alt }] : []), ...t.lido.imagens];
  if (!imgs.length && !t.lido.videos.length) add("imagens", 3, "Não há imagem nem vídeo.", "Coloque pelo menos a imagem de destaque.");
  else add("imagens", 9, "O artigo tem imagem ou vídeo.");
  if (imgs.length && tem) {
    const comAlt = imgs.filter((i) => i.alt.trim()), comK = comAlt.filter((i) => ks.some((x) => parte(i.alt, x) >= 0.5));
    if (!comAlt.length) add("alt", 6, "Nenhuma imagem tem texto alternativo.", "Descreva cada imagem para quem não enxerga e para o Google Imagens.");
    else if (!comK.length) add("alt", 6, "Nenhum texto alternativo reflete o assunto.", "Cite o assunto em pelo menos uma imagem em que faça sentido.");
    else if (imgs.length >= 5 && comK.length / imgs.length > 0.75) add("alt", 6, "Quase todas as imagens repetem a frase-chave no texto alternativo.", "Descreva o que a imagem mostra.");
    else if (imgs.length >= 5 && comK.length / imgs.length < 0.3) add("alt", 6, `${comK.length} de ${imgs.length} imagens refletem o assunto.`, "Com 5 ou mais imagens, o ideal é entre 30% e 75%.");
    else add("alt", 9, "Os textos alternativos das imagens refletem o assunto.");
  }

  // tamanho
  const faixas = e.pilar ? ([[900, 9], [400, 6], [0, -20]] as const) : ([[300, 9], [250, 6], [200, 3], [100, -10], [0, -20]] as const);
  const nt = faixas.find(([m]) => t.n >= m)![1], rec = e.pilar ? 900 : 300;
  add("tamanho", nt, nt === 9 ? `O texto tem ${t.n} palavras. Bom.` : `O texto tem ${t.n} palavras, abaixo do mínimo de ${rec}.`, nt === 9 ? undefined : "Desenvolva mais o assunto.");

  // links
  const ext = t.lido.links.filter((l) => externo(l.href)), int = t.lido.links.filter((l) => interno(l.href));
  const notaL = (l: typeof ext) => (!l.length ? 3 : l.every((x) => x.nofollow) ? 7 : l.some((x) => x.nofollow) ? 8 : 9);
  add("links-fora", notaL(ext), ext.length ? `Há ${pl(ext.length, "link para outro site", "links para outros sites")}.` : "Não há link para fonte externa.", ext.length ? undefined : "Cite a fonte oficial: lei no Planalto, decisão no tribunal, dado no órgão.");
  add("links-dentro", notaL(int), int.length ? `Há ${pl(int.length, "link para página do portal", "links para páginas do portal")}.` : "Não há link para outra página do portal.", int.length ? undefined : "Ligue para outras matérias do portal sobre o mesmo assunto.");

  // H1 no corpo
  if (t.lido.blocos.some((b) => b.tag === "h1")) add("h1", 1, "Há um título de nível 1 dentro do texto.", "O título da página já é o H1. Use intertítulos (H2 e H3).");

  else add("h1", 8, "O artigo tem um só título principal.");

  // título e descrição
  const lt = larguraTitulo(e.seoTitulo);
  if (!e.seoTitulo.trim()) add("titulo-larg", 1, "Falta o título SEO.");
  else if (lt > 600) add("titulo-larg", 3, `O título SEO passa da largura do Google (${lt} de 600 px) e será cortado.`, "Encurte, deixando o mais importante no começo.");
  else add("titulo-larg", 9, "O título SEO tem um bom tamanho.");
  const d = e.desc.trim().length;
  if (!d) add("desc", 1, "Falta a descrição.", "Sem ela, o Google escolhe um trecho qualquer do texto.");
  else if (d < 120) add("desc", 6, `A descrição tem ${d} caracteres.`, "Use entre 120 e 156.");
  else if (d > 156) add("desc", 6, `A descrição tem ${d} caracteres e será cortada.`, "Use entre 120 e 156.");
  else add("desc", 9, "A descrição tem um bom tamanho.");

  return { ...total(I), itens: I };
}
function total(I: Item[]): { nota: number; cor: Cor } {
  const v = I.filter((i) => i.nota !== 0);
  const s = v.reduce((x, i) => x + i.nota, 0), nota = v.length ? Math.max(0, Math.min(100, Math.round((s * 100) / (v.length * 9)))) : 0;
  return { nota, cor: corTotal(nota) };
}

/* ── leitura ── */
export function leitura(e: { corpo: string; pilar: boolean }, t = preparar(e.corpo)): Resultado & { numeros: { palavras: number; minutos: number; flesch: number; frases: number; porFrase: number } } {
  const I: Item[] = [];
  const add = (id: string, nota: number, texto: string, como?: string, marca?: Marca) => I.push({ id, nota, cor: corDe(nota), texto, como, marca });
  const F = t.lido.blocos.filter((b) => b.tag === "p" || b.tag === "li" || b.tag === "quote").flatMap((b) => frases(b.texto));
  const numeros = { palavras: t.n, minutos: Math.max(1, Math.round(t.n / 210)), flesch: flesch(F), frases: F.length, porFrase: F.length ? Math.round((F.flatMap(palavras).length / F.length) * 10) / 10 : 0 };
  if (t.n < 50) {
    add("texto", 3, "Ainda há pouco texto para analisar.", "Escreva mais um pouco.");
    return { nota: null, cor: "neutro", itens: I, numeros };
  }
  // intertítulos
  const lim = e.pilar ? 250 : 300, longas = t.secoes.filter((s) => s.n > lim), max = Math.max(...t.secoes.map((s) => s.n));
  if (t.n > lim) {
    if (t.secoes.length === 1) add("intertitulos", 2, "O texto é longo e não tem intertítulos.", `Coloque um a cada ${lim} palavras, no máximo.`);
    else if (!longas.length) add("intertitulos", 9, "Os intertítulos estão bem distribuídos.");
    else add("intertitulos", max > lim + 50 ? 3 : 6, `${pl(longas.length, "trecho passa", "trechos passam")} de ${lim} palavras sem intertítulo${longas[0].titulo ? ` (o primeiro: "${longas[0].titulo.slice(0, 50)}")` : " (a abertura)"}.`, "Divida com um H2 ou H3.");
  }
  // parágrafos
  const gr = t.paragrafos.filter((p) => palavras(p).length > 150);
  if (!gr.length) add("paragrafos", 9, "Nenhum parágrafo é longo demais.");
  else add("paragrafos", gr.some((p) => palavras(p).length > 200) ? 3 : 6, `${pl(gr.length, "parágrafo passa", "parágrafos passam")} de 150 palavras.`, "Quebre em dois ou três.", { tipo: "frase", trechos: gr });
  // frases longas (em português, mais de 25 palavras)
  const lg = F.filter((f) => palavras(f).length > 25), q = (lg.length / F.length) * 100;
  add("frases", q <= 25 ? 9 : q <= 30 ? 6 : 3, q <= 25 ? "O tamanho das frases está bom." : `${pct(q)} das frases têm mais de 25 palavras (o máximo é 25%).`, q <= 25 ? undefined : "Divida as frases longas em duas.", lg.length ? { tipo: "frase", trechos: lg } : undefined);
  // começos repetidos
  const ini = F.map((f) => {
    const w = palavras(norma(f));
    return /^(?:o|a|os|as|um|uma|uns|umas|este|esta|esse|essa|isso|isto)$/.test(w[0] || "") ? `${w[0]} ${w[1] || ""}` : w[0] || "";
  });
  const seq: string[] = [];
  for (let i = 0; i < ini.length; ) {
    let j = i;
    while (j < ini.length && ini[j] === ini[i]) j++;
    if (j - i >= 3) seq.push(...F.slice(i, j));
    i = j;
  }
  if (seq.length) add("comecos", 3, `Há 3 ou mais frases seguidas que começam igual ("${ini[F.indexOf(seq[0])]}").`, "Mude o começo de uma delas.", { tipo: "frase", trechos: seq });
  else add("comecos", 9, "As frases começam de jeitos variados.");
  // voz passiva
  const pv = F.filter(passiva), qp = (pv.length / F.length) * 100;
  add("passiva", qp <= 10 ? 9 : qp <= 15 ? 6 : 3, qp <= 10 ? "Pouca voz passiva. Bom." : `${pct(qp)} das frases estão na voz passiva (o máximo é 10%).`, qp <= 10 ? undefined : "Diga quem faz: \"o síndico convocou\" em vez de \"foi convocada\".", pv.length ? { tipo: "frase", trechos: pv } : undefined);
  // transição
  if (t.n >= 200) {
    const tr = F.filter(temTransicao), qt = (tr.length / F.length) * 100;
    add("transicao", qt >= 30 ? 9 : qt >= 20 ? 6 : 3, qt >= 30 ? "Boas palavras de transição." : `Só ${pct(qt)} das frases têm palavra de transição (o ideal é 30%).`, qt >= 30 ? undefined : "Ligue as ideias: porém, além disso, por exemplo, por isso, ou seja, nesse caso.", { tipo: "frase", trechos: tr });
  }
  const pen = I.reduce((s, i) => s + (i.cor === "ruim" ? 3 : i.cor === "medio" ? 2 : 0), 0);
  const nota = pen > 6 ? 30 : pen > 4 ? 60 : 90;
  return { nota, cor: corTotal(nota), itens: I, numeros };
}
