// Chamadas ao painel (PHP em /portal/painel/api). Erros viram exceção com a mensagem do servidor.
export class ErroApi extends Error {
  constructor(msg: string, public status: number) { super(msg); }
}

export async function api<T = any>(acao: string, dados: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch('/portal/painel/api', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Painel': '1' },
    body: JSON.stringify({ acao, ...dados }),
  });
  let j: any = null;
  try { j = await r.json(); } catch { /* resposta vazia */ }
  if (!r.ok || (j && j.erro)) {
    if (r.status === 401 && acao !== 'entrar' && acao !== 'primeiro') window.dispatchEvent(new CustomEvent('painel:saiu'));
    throw new ErroApi(j?.erro || 'Não foi possível falar com o servidor. Confira a internet e tente de novo.', r.status);
  }
  return j as T;
}

/** Reduz a imagem no navegador (até `max` px de largura, WebP) e envia. Artes de banner vão como estão (`original`). */
export async function enviarImagem(arquivo: File, opcoes: { max?: number; original?: boolean } = {}): Promise<{ url: string; w: number; h: number }> {
  let blob: Blob = arquivo;
  let nome = arquivo.name;
  if (!opcoes.original && /^image\/(jpeg|png|webp)$/.test(arquivo.type)) {
    const bmp = await createImageBitmap(arquivo);
    const max = opcoes.max ?? 1600;
    const esc = Math.min(1, max / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * esc);
    c.height = Math.round(bmp.height * esc);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const webp = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.84));
    if (webp && webp.size < arquivo.size) { blob = webp; nome = nome.replace(/\.\w+$/, '') + '.webp'; }
  }
  // o firewall do servidor recusa envio binário: a imagem vai em base64 dentro do JSON
  if (blob.size > 8 * 1024 * 1024) throw new ErroApi('A imagem passa de 8 MB. Reduza e tente de novo.', 413);
  const dados = await new Promise<string>((ok, nao) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = nao; fr.readAsDataURL(blob); });
  return api('imagem64', { dados, nome });
}

export const dataBr = (iso?: string | null, hora = false) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '') + (hora ? ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
};
export const num = (n: number) => (n || 0).toLocaleString('pt-BR');
export const pct = (a: number, b: number) => (b ? ((a / b) * 100).toFixed(2).replace('.', ',') + '%' : '0%');
