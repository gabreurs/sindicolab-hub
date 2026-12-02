// Devolutiva: frases-resumo, mensagem pronta e o PDF do relatório (gerado no navegador com pdf-lib).
// Mesmas regras do portal da UC: só se fala do que foi contado; comparação com o período anterior só quando há base.
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';

export const APARELHO: Record<string, string> = { c: 'Computador', t: 'Tablet', p: 'Celular' };
const n = (v: number) => (v || 0).toLocaleString('pt-BR');
const vz = (v: number, um: string, mais: string) => `${n(v)} ${v === 1 ? um : mais}`;
export const dataBR = (d: string) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');
export const taxa = (c: number, e: number) => (e ? ((c / e) * 100).toFixed(2).replace('.', ',') + '%' : '—');

export type Rel = {
  tipo: 'anunciante' | 'apoiador'; alvo: any; de: string; ate: string; inicio: string | null; campanha?: number | null; campanhas?: any[]; pecas?: any[]; posicoes?: Record<string, any>;
  total: { exib: number; cliq: number }; anterior: { exib: number; cliq: number }; por_dia: any[]; por_posicao?: any[]; por_peca?: any[]; por_campanha?: any[]; por_aparelho: any[]; envios: any[]; prints?: any[];
};

const num = (x: any) => ({ exib: +x.exib || 0, cliq: +x.cliq || 0 });
const comeco = (r: Rel) => (r.inicio && r.de < r.inicio && r.inicio <= r.ate ? r.inicio : r.de);

export function resumo(r: Rel): string[] {
  const t = num(r.total), oque = r.tipo === 'apoiador' ? 'o logo' : 'os banners', sing = r.tipo === 'apoiador';
  if (!t.exib && !t.cliq) return [];
  const de = comeco(r);
  const f = [`De ${dataBR(de)} a ${dataBR(r.ate)}, ${oque} ${sing ? 'apareceu' : 'apareceram'} ${vz(t.exib, 'vez', 'vezes')} e ${sing ? 'recebeu' : 'receberam'} ${vz(t.cliq, 'clique', 'cliques')}.`];
  const ap = r.por_aparelho.map(num).map((x, i) => ({ ...x, disp: r.por_aparelho[i].disp })).filter((x) => x.exib);
  if (ap.length > 1 && t.exib >= 20) f.push(`${Math.round((ap[0].exib / t.exib) * 100)}% das exibições foram em ${APARELHO[ap[0].disp].toLowerCase()}.`);
  if (r.por_dia.length >= 5 && t.exib >= 20) {
    const m = r.por_dia.reduce((a, b) => (+b.exib > +a.exib ? b : a));
    f.push(`O dia com mais exibições foi ${dataBR(m.dia)}, com ${n(+m.exib)}.`);
  }
  const a = num(r.anterior);
  if (r.inicio && r.de > r.inicio && a.exib >= 20) {
    const v = Math.round(((t.exib - a.exib) / a.exib) * 100);
    f.push(`Em relação ao período anterior do mesmo tamanho, as exibições ${v === 0 ? 'ficaram iguais' : v > 0 ? `subiram ${v}%` : `caíram ${-v}%`}.`);
  }
  return f;
}

export function mensagem(r: Rel): string {
  const t = num(r.total), sing = r.tipo === 'apoiador', oque = sing ? 'O logo' : 'Os banners';
  if (!t.exib && !t.cliq) return '';
  return `Oi, tudo bem? Segue o resultado de ${r.alvo.nome} no Portal SíndicoLab, de ${dataBR(comeco(r)).slice(0, 5)} a ${dataBR(r.ate)}.\n\n${oque} ${sing ? 'apareceu' : 'apareceram'} ${vz(t.exib, 'vez', 'vezes')} e ${sing ? 'recebeu' : 'receberam'} ${vz(t.cliq, 'clique', 'cliques')}${t.cliq ? ` (taxa de ${taxa(t.cliq, t.exib)})` : ''}. O relatório completo está em anexo.\n\nQualquer dúvida, é só me chamar.`;
}

/* ---------- PDF ---------- */
const TINTA = rgb(0.04, 0.06, 0.12), AZUL = rgb(0.18, 0.36, 0.92), AMBAR = rgb(1, 0.69, 0.13), MUDO = rgb(0.36, 0.4, 0.47), FRACO = rgb(0.54, 0.57, 0.65), LINHA = rgb(0.89, 0.91, 0.94), CINZA = rgb(0.96, 0.97, 0.98);
// a fonte padrão do PDF (WinAnsi) não tem todos os caracteres: troca o que não tiver
const limpa = (t: string) => String(t ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E -ÿ–—…•€]/g, '');

async function imagem(pdf: PDFDocument, url: string, png = false): Promise<PDFImage | null> {
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((ok, nao) => { img.onload = ok; img.onerror = nao; img.src = url; });
    const max = 1400, esc = Math.min(1, max / img.naturalWidth);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * esc)); c.height = Math.max(1, Math.round(img.naturalHeight * esc));
    const x = c.getContext('2d')!;
    if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(img, 0, 0, c.width, c.height);
    const dados = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.86);
    const bin = Uint8Array.from(atob(dados.split(',')[1]), (ch) => ch.charCodeAt(0));
    return png ? await pdf.embedPng(bin) : await pdf.embedJpg(bin);
  } catch { return null; }
}

function quebra(t: string, f: PDFFont, tam: number, larg: number): string[] {
  const out: string[] = []; let l = '';
  for (const p of limpa(t).split(/\s+/)) {
    const tent = l ? l + ' ' + p : p;
    if (f.widthOfTextAtSize(tent, tam) > larg && l) { out.push(l); l = p; } else l = tent;
  }
  if (l) out.push(l);
  return out;
}

export async function gerarPdf(r: Rel, opcoes: { pecas: any[]; prints: any[] }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(limpa(`Relatório de mídia: ${r.alvo.nome}`)); pdf.setAuthor('Portal SíndicoLab'); pdf.setCreator('Painel do Portal SíndicoLab');
  const reg = await pdf.embedFont(StandardFonts.Helvetica), neg = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await imagem(pdf, '/_portal/marcas/logo-sindicolab-white.svg', true);
  const W = 595, H = 842, M = 48;
  let pg: PDFPage, y = 0;
  const nova = () => {
    pg = pdf.addPage([W, H]); y = H - M;
    pg.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: AMBAR });
  };
  const precisa = (h: number) => { if (y - h < M + 30) nova(); };
  const txt = (t: string, o: { x?: number; tam?: number; f?: PDFFont; cor?: any; larg?: number; esp?: number } = {}) => {
    const tam = o.tam ?? 10.5, f = o.f ?? reg, larg = o.larg ?? W - 2 * M;
    for (const l of quebra(t, f, tam, larg)) { precisa(tam * 1.5); pg.drawText(l, { x: o.x ?? M, y: y - tam, size: tam, font: f, color: o.cor ?? TINTA }); y -= tam * (o.esp ?? 1.45); }
  };
  // título nunca fica sozinho no pé da página: precisa caber com pelo menos duas linhas do conteúdo
  const titulo = (t: string, folga = 100) => { precisa(folga); y -= 10; pg.drawText(limpa(t), { x: M, y: y - 14, size: 14, font: neg, color: TINTA }); y -= 26; };

  // capa
  pdf.addPage([W, H]); pg = pdf.getPages()[0];
  pg.drawRectangle({ x: 0, y: H - 230, width: W, height: 230, color: TINTA });
  pg.drawRectangle({ x: 0, y: H - 236, width: W, height: 6, color: AMBAR });
  if (logo) { const lw = 150, lh = (logo.height / logo.width) * lw; pg.drawImage(logo, { x: M, y: H - 70 - lh / 2, width: lw, height: lh }); }
  pg.drawText('RELATÓRIO DE MÍDIA', { x: M, y: H - 130, size: 10, font: neg, color: AMBAR });
  pg.drawText(limpa(r.alvo.nome).slice(0, 48), { x: M, y: H - 162, size: 26, font: neg, color: rgb(1, 1, 1) });
  const camp = r.campanha && r.campanhas ? r.campanhas.find((c: any) => +c.id === +r.campanha!) : null;
  const sub = r.tipo === 'apoiador' ? 'Logo na faixa de patrocinadores do portal' : camp ? `Campanha: ${camp.nome}` : 'Todas as campanhas';
  pg.drawText(limpa(`${sub} · ${dataBR(comeco(r))} a ${dataBR(r.ate)}`), { x: M, y: H - 190, size: 11, font: reg, color: rgb(0.8, 0.83, 0.9) });
  y = H - 280;

  // números
  const t = num(r.total), caixas: [string, string][] = [['Exibições', n(t.exib)], ['Cliques', n(t.cliq)], ['Taxa de clique', taxa(t.cliq, t.exib)]];
  const cw = (W - 2 * M - 24) / 3;
  caixas.forEach(([rot, v], i) => {
    const x = M + i * (cw + 12);
    pg.drawRectangle({ x, y: y - 74, width: cw, height: 74, color: CINZA, borderColor: LINHA, borderWidth: 1 });
    pg.drawText(limpa(rot), { x: x + 14, y: y - 24, size: 9.5, font: reg, color: MUDO });
    pg.drawText(limpa(v), { x: x + 14, y: y - 56, size: 24, font: neg, color: TINTA });
  });
  y -= 100;
  const fr = resumo(r);
  if (fr.length) { txt(fr.join(' '), { tam: 11.5, cor: TINTA, esp: 1.5 }); y -= 6; }
  else txt('Não houve exibição contada neste período.', { cor: MUDO });

  // gráfico por dia
  const dias = r.por_dia.map((d) => ({ d: d.dia, v: +d.exib || 0 }));
  if (dias.length > 1) {
    titulo('Exibições por dia');
    const gh = 140, gw = W - 2 * M, max = Math.max(1, ...dias.map((d) => d.v)), bw = gw / dias.length;
    precisa(gh + 30);
    pg.drawLine({ start: { x: M, y: y - gh }, end: { x: M + gw, y: y - gh }, thickness: 0.8, color: LINHA });
    dias.forEach((d, i) => {
      const h = (d.v / max) * (gh - 14);
      pg.drawRectangle({ x: M + i * bw + bw * 0.15, y: y - gh, width: Math.max(1, bw * 0.7), height: Math.max(0.5, h), color: AZUL });
    });
    pg.drawText(limpa(`máx. ${n(max)}`), { x: M, y: y - 8, size: 8.5, font: reg, color: FRACO });
    const marcas = [0, Math.floor(dias.length / 2), dias.length - 1];
    marcas.forEach((i) => pg.drawText(dataBR(dias[i].d).slice(0, 5), { x: Math.min(M + gw - 22, M + i * bw), y: y - gh - 12, size: 8, font: reg, color: FRACO }));
    y -= gh + 24;
  }

  // tabelas
  const tabela = (tit: string, col: string, linhas: { nome: string; exib: number; cliq: number }[]) => {
    if (!linhas.length) return;
    titulo(tit);
    const xs = [M, W - M - 210, W - M - 120, W - M - 50];
    const cab = (y0: number) => { [col, 'Exibições', 'Cliques', 'Taxa'].forEach((c, i) => pg.drawText(c, { x: xs[i], y: y0, size: 8.5, font: neg, color: FRACO })); };
    precisa(30); cab(y - 10); y -= 20;
    for (const l of linhas) {
      precisa(22);
      pg.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.5, color: LINHA });
      const nome = quebra(l.nome, reg, 9.5, xs[1] - M - 12)[0] || '';
      pg.drawText(nome, { x: xs[0], y: y - 10, size: 9.5, font: reg, color: TINTA });
      [n(l.exib), n(l.cliq), taxa(l.cliq, l.exib)].forEach((v, i) => pg.drawText(limpa(v), { x: xs[i + 1], y: y - 10, size: 9.5, font: reg, color: TINTA }));
      y -= 20;
    }
    y -= 6;
  };
  const pos = r.posicoes || {};
  if (r.por_posicao) tabela('Por lugar do site', 'Lugar', r.por_posicao.map((l) => ({ nome: pos[l.pos]?.nome || l.pos, ...num(l) })));
  if (r.por_peca) tabela('Por banner', 'Banner', r.por_peca.map((l) => ({ nome: l.nome, ...num(l) })));
  if (r.por_campanha && !r.campanha && r.por_campanha.length > 1) tabela('Por campanha', 'Campanha', r.por_campanha.map((l) => ({ nome: l.nome, ...num(l) })));
  tabela('Por aparelho', 'Aparelho', r.por_aparelho.map((l) => ({ nome: APARELHO[l.disp] || l.disp, ...num(l) })));

  // os banners
  if (opcoes.pecas.length) {
    titulo('Os banners', 200);
    for (const p of opcoes.pecas) {
      precisa(150);
      if (p.tipo === 'composta') {
        const a = p.arte || {};
        pg.drawRectangle({ x: M, y: y - 90, width: 240, height: 90, color: TINTA });
        const lg = a.logo ? await imagem(pdf, a.logo, true) : null;
        if (lg) { const lh = 28, lw = Math.min(90, (lg.width / lg.height) * lh); pg.drawImage(lg, { x: M + 14, y: y - 59, width: lw, height: lh }); }
        quebra(a.titulo || '', neg, 9, 110).slice(0, 4).forEach((l, i) => pg.drawText(l, { x: M + 118, y: y - 30 - i * 12, size: 9, font: neg, color: rgb(1, 1, 1) }));
      } else {
        const im = await imagem(pdf, p.arte);
        if (im) { const bw = 240, bh = Math.min(140, (im.height / im.width) * bw); pg.drawImage(im, { x: M, y: y - bh, width: (im.width / im.height) * bh, height: bh }); }
      }
      const lugares = (p.posicoes || []).map((k: string) => pos[k]?.nome).filter(Boolean).join(', ');
      let yy = y;
      [[p.nome, neg, 11], [lugares ? `Onde: ${lugares}` : '', reg, 9], [p.link ? `Link: ${p.link}` : 'Sem link', reg, 9]].forEach(([tx, f, tam]: any) => {
        for (const l of quebra(tx, f, tam, W - M - (M + 256))) { pg.drawText(l, { x: M + 256, y: yy - tam, size: tam, font: f, color: f === neg ? TINTA : MUDO }); yy -= tam * 1.45; }
      });
      y -= 150;
    }
  }

  // prints do site
  if (opcoes.prints.length) {
    nova(); titulo('O banner no site');
    for (const p of opcoes.prints) {
      const im = await imagem(pdf, p.arquivo);
      if (!im) continue;
      const lw = W - 2 * M, lh = Math.min(420, (im.height / im.width) * lw), lw2 = (im.width / im.height) * lh;
      precisa(lh + 40);
      pg.drawImage(im, { x: M, y: y - lh, width: lw2, height: lh });
      pg.drawRectangle({ x: M, y: y - lh, width: lw2, height: lh, borderColor: LINHA, borderWidth: 1 });
      y -= lh + 6;
      if (p.legenda) txt(p.legenda, { tam: 9.5, cor: MUDO });
      y -= 14;
    }
  }

  // rodapé em todas as páginas
  const ps = pdf.getPages();
  const nota = quebra('Contagem própria do Portal SíndicoLab: a exibição conta quando metade do banner fica 1 segundo na tela. Robôs e a equipe do portal não contam.', reg, 7.5, W - 2 * M - 40);
  ps.forEach((p, i) => {
    nota.forEach((l, k) => p.drawText(l, { x: M, y: 30 - k * 10, size: 7.5, font: reg, color: FRACO }));
    const pn = `${i + 1}/${ps.length}`;
    p.drawText(pn, { x: W - M - reg.widthOfTextAtSize(pn, 7.5), y: 30, size: 7.5, font: reg, color: FRACO });
  });
  return pdf.save();
}

export function baixar(bytes: Uint8Array, nome: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export function csv(linhas: (string | number)[][], nome: string) {
  const t = '﻿' + linhas.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
