// Copiado do portal da Universidade Condominial (Studio Marqo), só com o domínio trocado.
// Leitor do HTML do artigo para a análise. Entende o HTML que o editor produz; roda no navegador e no servidor.

export type Link = { href: string; texto: string; nofollow: boolean };
export type Imagem = { src: string; alt: string };
export type Bloco = { tag: "p" | "h1" | "h2" | "h3" | "h4" | "li" | "quote" | "cell" | "cap"; texto: string; nivel?: number };
export type Lido = { blocos: Bloco[]; links: Link[]; imagens: Imagem[]; videos: string[]; faq: { q: string; a: string }[]; tabelas: number; listas: number };

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ordm: "º", ordf: "ª", sect: "§", deg: "°", times: "×", bull: "•", euro: "€" };
export const texto = (t: string) => t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(\w+);/g, (m, n) => ENT[n.toLowerCase()] ?? m);
export const semTags = (h: string) => texto(h.replace(/<br\s*\/?>/gi, " ").replace(/<\/(?:p|div|li|h\d|td|th|tr|blockquote)>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const attr = (s: string, n: string) => {
  const m = s.match(new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? texto(m[1] ?? m[2] ?? m[3] ?? "") : "";
};
const BLOCO: Record<string, Bloco["tag"]> = { p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4", h5: "h4", h6: "h4", li: "li", td: "cell", th: "cell", figcaption: "cap", summary: "h3" };

export function ler(html: string): Lido {
  const r: Lido = { blocos: [], links: [], imagens: [], videos: [], faq: [], tabelas: 0, listas: 0 };
  const pilha: Bloco["tag"][] = [];
  let buf = "", a: { href: string; rel: string; ini: number } | null = null, quote = 0, q: string | null = null, resp = "", dentroFaq = 0;
  const solta = () => {
    const t = texto(buf.replace(/<br>/g, " ")).replace(/\s+/g, " ").trim();
    buf = "";
    if (!t) return;
    const tag = pilha[pilha.length - 1] || "p";
    if (dentroFaq && q !== null && tag !== "h3") resp += (resp ? " " : "") + t;
    r.blocos.push({ tag: quote && tag === "p" ? "quote" : tag, texto: t });
  };
  const re = /<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)|</gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) {
      buf += m[4];
      continue;
    }
    if (!m[2]) continue;
    const fecha = !!m[1], t = m[2].toLowerCase(), at = m[3] || "";
    if (t === "br") {
      // duas quebras seguidas valem um parágrafo novo
      if (/<br>\s*$/.test(buf)) (buf = buf.replace(/<br>\s*$/, "")), solta();
      else buf += "<br>";
    }
    else if (t === "img") {
      r.imagens.push({ src: attr(at, "src"), alt: attr(at, "alt") });
    } else if (t === "iframe") {
      if (!fecha) r.videos.push(attr(at, "src"));
    } else if (t === "a") {
      if (!fecha) a = { href: attr(at, "href"), rel: attr(at, "rel"), ini: buf.length };
      else if (a) {
        r.links.push({ href: a.href, texto: texto(buf.slice(a.ini).replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim(), nofollow: /nofollow|sponsored|ugc/.test(a.rel) });
        a = null;
      }
    } else if (t === "details") {
      if (!fecha) (solta(), dentroFaq++, (q = ""), (resp = ""));
      else {
        solta();
        if (q) r.faq.push({ q, a: resp });
        dentroFaq = Math.max(0, dentroFaq - 1);
        q = null;
      }
    } else if (BLOCO[t]) {
      if (!fecha) (solta(), pilha.push(BLOCO[t]));
      else {
        if (t === "summary") {
          q = texto(buf.replace(/<br>/g, " ")).replace(/\s+/g, " ").trim();
        }
        solta();
        pilha.pop();
      }
    } else if (t === "blockquote") (solta(), (quote = Math.max(0, quote + (fecha ? -1 : 1))));
    else if (t === "ul" || t === "ol") (solta(), fecha || r.listas++);
    else if (t === "table") (solta(), fecha || r.tabelas++);
    else if (/^(?:div|section|article|figure|hr|tr|tbody|thead)$/.test(t)) solta();
  }
  solta();
  return r;
}
