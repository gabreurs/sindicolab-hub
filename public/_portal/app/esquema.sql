create table if not exists config (k text primary key, v text not null);

create table if not exists categorias (
  id integer primary key, slug text not null unique, nome text not null, cor text not null default '#2f5bea',
  ordem integer not null default 0, ativa integer not null default 1
);
create table if not exists autores (
  id integer primary key, slug text not null unique, nome text not null, papel text, bio text, foto text,
  colunista integer not null default 0
);
create table if not exists artigos (
  id integer primary key, slug text not null unique, titulo text not null, resumo text not null default '', html text not null default '',
  capa text, capa_alt text not null default '', categoria_id integer references categorias(id), autor_id integer references autores(id),
  estado text not null default 'rascunho', publicado_em text, atualizado_em text, seo_titulo text, seo_desc text, imagem_social text,
  destaque integer not null default 0, origem text not null default 'painel', views_importadas integer not null default 0
);
create index if not exists art_pub on artigos(estado, publicado_em);
create index if not exists art_cat on artigos(categoria_id);

-- leituras reais (uma linha por matéria por dia); as visualizações do banco antigo ficam só em views_importadas
create table if not exists leituras (dia text not null, artigo_id integer not null, n integer not null default 0, primary key (dia, artigo_id)) without rowid;

-- endereços antigos que mudaram (301)
create table if not exists desvios (de text primary key, para text not null, quando text not null);

-- mídia: anunciante > campanha > peças; cada peça entra em uma ou mais posições
create table if not exists anunciantes (id integer primary key, nome text not null unique collate nocase, site text);
create table if not exists campanhas (
  id integer primary key, anunciante_id integer not null references anunciantes(id), nome text not null,
  inicio text not null, fim text, peso integer not null default 1, exclusiva integer not null default 0,
  situacao text not null default 'ativa', criado text not null, por text
);
create table if not exists pecas (
  id integer primary key, campanha_id integer not null references campanhas(id), nome text not null,
  tipo text not null default 'imagem', arte text not null, arte_movel text, link text, w integer not null default 0, h integer not null default 0,
  posicoes text not null default '[]', temas text not null default '[]', situacao text not null default 'ativa'
);
create index if not exists pecas_c on pecas(campanha_id);
-- exibições e cliques por dia, peça, posição e aparelho (c = computador, t = tablet, p = celular)
create table if not exists dias (
  dia text not null, peca_id integer not null, pos text not null, disp text not null,
  exib integer not null default 0, cliq integer not null default 0,
  primary key (dia, peca_id, pos, disp)
) without rowid;
create table if not exists apoiadores (id integer primary key, nome text not null, logo text not null, link text, ordem integer not null default 0, ativo integer not null default 1);

-- painel: equipe, sessões, convites, tentativas de entrada e versões das matérias
create table if not exists usuarios (
  id integer primary key, nome text not null, email text not null unique collate nocase, papel text not null,
  senha text, ativo integer not null default 1, criado text not null, ultimo text
);
create table if not exists sessoes (hash text primary key, usuario_id integer not null, expira integer not null);
create table if not exists convites (hash text primary key, usuario_id integer not null, expira integer not null);
create table if not exists tentativas (chave text not null, quando integer not null);
create index if not exists tent_i on tentativas(chave, quando);
create table if not exists revisoes (id integer primary key, artigo_id integer not null, quando text not null, por text not null, tipo text not null, dados text not null);
create index if not exists rev_a on revisoes(artigo_id);

-- devolutiva: relatórios enviados e prints do banner no site
create table if not exists envios (id integer primary key, tipo text not null, alvo integer not null, de text not null, ate text not null, quando text not null, por text not null);
create table if not exists prints (id integer primary key, anunciante integer not null, arquivo text not null, legenda text not null default '', quando text not null, por text not null);

-- conteúdo que era do /admin (Supabase): site, Academy e clientes. Um registro por item, em JSON, por coleção.
create table if not exists registros (colecao text not null, id text not null, dados text not null, ordem integer not null default 0, atualizado text not null, primary key (colecao, id)) without rowid;

-- Academy sem o Supabase: contas (senha em bcrypt, as antigas vieram do backup), sessões e links de convite/nova senha
create table if not exists acad_contas (id text primary key, email text not null unique collate nocase, senha text, criado text not null);
create table if not exists acad_sessoes (hash text primary key, usuario text not null, expira integer not null);
create table if not exists acad_tokens (hash text primary key, email text not null, tipo text not null, dados text not null default '{}', expira integer not null);
