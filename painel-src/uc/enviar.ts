// Ponte entre as telas do painel da UC e a API do SíndicoLab (/portal/painel/api). As telas chamam enviar("rota") como
// na UC; aqui cada rota vira a ação correspondente. Imagens vão em base64 (o firewall do servidor recusa envio binário).
import { api, enviarImagem } from '../api';
import { BASE } from '../nav';

export const P = (c = '') => BASE + c; // endereço dentro do painel

export async function enviar(rota: string, corpo: any = {}): Promise<Record<string, any>> {
  const [a, b, c] = rota.split('/');
  const n = Number(b) || 0;
  switch (a) {
    case 'sair': await api('sair').catch(() => {}); location.href = P(); return {};
    case 'campanhas':
      if (c === 'situacao') return api('campanha_situacao', { id: n, situacao: corpo.situacao });
      return api('campanha_salvar', { id: n || 0, anunciante: corpo.anunciante, nome: corpo.nome, inicio: corpo.inicio, fim: corpo.fim || '', peso: corpo.preferencial ? 4 : 1, exclusiva: corpo.exclusiva ? 1 : 0, situacao: corpo.situacao });
    case 'envios': return api('envio_marcar', corpo);
    case 'prints':
      if (b === 'tirar') return api('print_tirar', { id: Number(c) });
      return api('print_salvar', { anunciante: n, arquivo: corpo.arquivo, legenda: corpo.legenda || '' });
    case 'apoiadores':
      if (c === 'ligar') return api('apoiador_ligar', { id: n, ativo: corpo.ativo });
      if (c === 'mover') return api('apoiador_mover', { id: n, passo: corpo.passo });
      return api('apoiador_salvar', { id: n || 0, ...corpo });
    case 'acessos':
      if (!b) return api('usuario_salvar', { nome: corpo.nome, email: corpo.email, papel: corpo.papel });
      if (c === 'link') return api('usuario_link', { id: n });
      if (c === 'papel') return api('usuario_papel', { id: n, papel: corpo.papel });
      return api('usuario_ativo', { id: n, ativo: corpo.ativo });
    case 'artigos': return api('artigo_salvar', { id: 0, titulo: 'Nova matéria', estado: 'rascunho' });
  }
  throw new Error('Ação desconhecida: ' + rota);
}

/** Envia um banner (novo quando vem a campanha, ou troca quando vem o id dele). */
export async function enviarBanner(v: { f: File | null; nome: string; link: string; pos: string[]; temas: string[] }, alvo: { campanha: number } | { banner: number }, situacao = 'ativa') {
  let arte: { url: string; w: number; h: number } | null = null;
  if (v.f) {
    if (v.f.size > 3 * 1024 * 1024) throw new Error('A imagem passa de 3 MB. Peça uma versão mais leve.');
    arte = await enviarImagem(v.f, { original: true });
  }
  if ('banner' in alvo) return api('peca_mudar', { id: alvo.banner, nome: v.nome, link: v.link, posicoes: v.pos, temas: v.temas, situacao, ...(arte ? { arte: arte.url, w: arte.w, h: arte.h } : {}) });
  if (!arte) throw new Error('Escolha a imagem do banner.');
  return api('peca_salvar', { campanha_id: alvo.campanha, tipo: 'imagem', nome: v.nome, link: v.link, posicoes: v.pos, temas: v.temas, situacao, arte: arte.url, w: arte.w, h: arte.h });
}
