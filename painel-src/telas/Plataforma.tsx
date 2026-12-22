// Site, Academy, Clientes e Sistema: as telas que eram do /admin, descritas campo a campo (nomes das colunas do Supabase).
import { Colecao, ST, type Aba } from './Colecao';

const eventos: Aba = { col: 'eventos', n: 'Eventos', titulo: 'evento', desc: 'Aparecem em /eventos no site. Só os publicados saem para o público.',
  colunas: ['title', 'starts_at', 'format', 'status'], novo: { status: 'draft', format: 'presencial', is_featured: false },
  campos: [{ k: 'title', n: 'Título' }, { k: 'slug', n: 'Endereço', dica: 'Fica em branco para gerar pelo título.' }, { k: 'short_description', n: 'Resumo', t: 'area' },
    { k: 'content', n: 'Descrição completa', t: 'area', largo: true }, { k: 'cover_url', n: 'Capa', t: 'imagem' },
    { k: 'starts_at', n: 'Começa em', t: 'datahora' }, { k: 'ends_at', n: 'Termina em', t: 'datahora' }, { k: 'time_label', n: 'Horário como aparece', dica: 'ex.: 14h às 18h' },
    { k: 'format', n: 'Formato', t: 'select', op: [['presencial', 'Presencial'], ['online', 'Online']] }, { k: 'location', n: 'Local' }, { k: 'city', n: 'Cidade' },
    { k: 'external_url', n: 'Link do evento', t: 'url' }, { k: 'sympla_url', n: 'Link do Sympla', t: 'url' }, ST, { k: 'is_featured', n: 'Destaque na página', t: 'check' }] };

const materiais: Aba = { col: 'materiais', n: 'Materiais', titulo: 'material', desc: 'Aparecem em /materiais no site, para baixar. Envie o PDF aqui mesmo.',
  colunas: ['title', 'type', 'category', 'status'], novo: { status: 'draft', cta_label: 'Baixar grátis', is_featured: false, format: 'PDF' },
  campos: [{ k: 'title', n: 'Título' }, { k: 'slug', n: 'Endereço', dica: 'Fica em branco para gerar pelo título.' }, { k: 'description', n: 'Descrição', t: 'area' },
    { k: 'category', n: 'Categoria', dica: 'ex.: Assembleias, Finanças, Manutenção' }, { k: 'type', n: 'Tipo', t: 'select', op: [['Checklist', 'Checklist'], ['Modelo', 'Modelo'], ['Guia', 'Guia'], ['Planilha', 'Planilha'], ['E-book', 'E-book']] }, { k: 'cover_url', n: 'Capa (1600 × 1000 px)', t: 'imagem' }, { k: 'file_url', n: 'Arquivo', t: 'pdf' },
    { k: 'highlights', n: 'O que tem dentro (um item por linha)', t: 'area' }, { k: 'pages', n: 'Páginas', t: 'numero' }, { k: 'sort_order', n: 'Ordem na lista', t: 'numero' },
    { k: 'cta_label', n: 'Texto do botão' }, { k: 'published_at', n: 'Publicado em', t: 'datahora' }, ST, { k: 'is_featured', n: 'Destaque', t: 'check' }] };

const cursos: Aba = { col: 'cursos', n: 'Cursos', titulo: 'curso', desc: 'Catálogo da Academy. Exclusivo = só a organização dona vê; global = todas as Academies que liberarem.',
  colunas: ['title', 'category_id', 'visibility', 'status'], filtro: { k: 'owner_org_id', n: 'Dono', aux: 'orgs', vazio: 'Todos os donos' }, novo: { status: 'draft', visibility: 'global', is_featured: false, is_required: false },
  campos: [{ k: 'title', n: 'Título' }, { k: 'slug', n: 'Endereço' }, { k: 'subtitle', n: 'Subtítulo' }, { k: 'description', n: 'Descrição', t: 'area' },
    { k: 'cover_url', n: 'Capa', t: 'imagem' }, { k: 'banner_url', n: 'Banner', t: 'imagem' }, { k: 'instructor_name', n: 'Instrutor' }, { k: 'instructor_bio', n: 'Sobre o instrutor', t: 'area' },
    { k: 'duration_minutes', n: 'Duração (minutos)', t: 'numero' }, { k: 'level', n: 'Nível', t: 'select', op: [['Iniciante', 'Iniciante'], ['Intermediário', 'Intermediário'], ['Avançado', 'Avançado']] },
    { k: 'category_id', n: 'Categoria', t: 'select', aux: 'categorias_curso' }, { k: 'owner_org_id', n: 'Organização dona', t: 'select', aux: 'orgs', vazio: 'Plataforma SíndicoLab' },
    { k: 'visibility', n: 'Visibilidade', t: 'select', op: [['global', 'Global'], ['exclusive', 'Exclusivo da organização']] }, ST,
    { k: 'delivery_type', n: 'Como o curso é entregue', t: 'select', op: [['learning_studio_embed', 'Learning Studio (embed)'], ['lessons', 'Aulas em vídeo'], ['external', 'Link externo']] },
    { k: 'embed_url', n: 'Endereço do curso (embed)', t: 'url' }, { k: 'external_checkout_url', n: 'Link de compra', t: 'url' }, { k: 'price_brl', n: 'Preço (R$)', t: 'numero' },
    { k: 'access_label', n: 'Rótulo de acesso' }, { k: 'is_featured', n: 'Destaque no catálogo', t: 'check' }, { k: 'is_required', n: 'Obrigatório', t: 'check' }] };

const categorias: Aba = { col: 'categorias_curso', n: 'Categorias', titulo: 'categoria', desc: 'Agrupam os cursos no catálogo.', colunas: ['name', 'slug', 'sort_order'],
  campos: [{ k: 'name', n: 'Nome' }, { k: 'slug', n: 'Endereço' }, { k: 'description', n: 'Descrição', t: 'area' }, { k: 'sort_order', n: 'Ordem', t: 'numero' }] };

const modulos: Aba = { col: 'modulos', n: 'Módulos', titulo: 'módulo', desc: 'Partes de cada curso, na ordem.', colunas: ['title', 'course_id', 'sort_order'],
  filtro: { k: 'course_id', n: 'Curso', aux: 'cursos', vazio: 'Todos os cursos' },
  campos: [{ k: 'course_id', n: 'Curso', t: 'select', aux: 'cursos' }, { k: 'title', n: 'Título' }, { k: 'description', n: 'Descrição', t: 'area' }, { k: 'sort_order', n: 'Ordem', t: 'numero' }] };

const aulas: Aba = { col: 'aulas', n: 'Aulas', titulo: 'aula', desc: 'Cada aula pertence a um módulo. O vídeo pode ser de qualquer plataforma com link de incorporação.', colunas: ['title', 'course_id', 'sort_order', 'is_preview'],
  filtro: { k: 'course_id', n: 'Curso', aux: 'cursos', vazio: 'Todos os cursos' }, novo: { is_preview: false },
  campos: [{ k: 'course_id', n: 'Curso', t: 'select', aux: 'cursos' }, { k: 'module_id', n: 'Módulo', t: 'select', aux: 'modulos' }, { k: 'title', n: 'Título' }, { k: 'slug', n: 'Endereço' },
    { k: 'description', n: 'Descrição', t: 'area' }, { k: 'video_url', n: 'Vídeo', t: 'url' }, { k: 'duration_seconds', n: 'Duração (segundos)', t: 'numero' }, { k: 'sort_order', n: 'Ordem', t: 'numero' },
    { k: 'is_preview', n: 'Aula aberta (prévia grátis)', t: 'check' }] };

const catalogo: Aba = { col: 'catalogo', n: 'Quem vê cada curso', titulo: 'liberação', desc: 'Que curso aparece na Academy de cada cliente.', colunas: ['organization_id', 'course_id', 'is_visible'],
  filtro: { k: 'organization_id', n: 'Organização', aux: 'orgs', vazio: 'Todas as organizações' }, novo: { is_visible: true },
  campos: [{ k: 'organization_id', n: 'Organização', t: 'select', aux: 'orgs' }, { k: 'course_id', n: 'Curso', t: 'select', aux: 'cursos' }, { k: 'is_visible', n: 'Visível', t: 'check' }] };

const matriculas: Aba = { col: 'matriculas', n: 'Matrículas', titulo: 'matrícula', desc: 'Quem se matriculou em quê (histórico até 27/11).', colunas: ['course_id', 'status', 'created_at'],
  campos: [{ k: 'course_id', n: 'Curso', aux: 'cursos' }, { k: 'user_id', n: 'Usuário' }, { k: 'status', n: 'Situação' }, { k: 'created_at', n: 'Quando', t: 'datahora' }] };

const orgs: Aba = { col: 'orgs', n: 'Organizações', titulo: 'organização', desc: 'Clientes da Academy (cada um com a sua Academy) e a própria plataforma.', colunas: ['name', 'slug', 'status', 'user_limit'],
  novo: { status: 'active', is_platform: false },
  campos: [{ k: 'name', n: 'Nome' }, { k: 'slug', n: 'Identificador' }, { k: 'status', n: 'Situação', t: 'select', op: [['active', 'Ativa'], ['suspended', 'Suspensa']] },
    { k: 'user_limit', n: 'Limite de usuários', t: 'numero' }, { k: 'is_platform', n: 'É a plataforma (SíndicoLab)', t: 'check' }] };

const dominios: Aba = { col: 'dominios', n: 'Domínios', titulo: 'domínio', desc: 'Endereço de cada Academy. O domínio do cliente precisa apontar para o servidor do SíndicoLab.', colunas: ['hostname', 'organization_id', 'is_primary'],
  novo: { is_primary: true }, campos: [{ k: 'hostname', n: 'Domínio', dica: 'ex.: academy.cliente.com.br' }, { k: 'organization_id', n: 'Organização', t: 'select', aux: 'orgs' }, { k: 'is_primary', n: 'Principal', t: 'check' }] };

const cor = (k: string, n: string) => ({ k, n, t: 'cor' as const });
const marcas: Aba = { col: 'marcas', n: 'Marca das Academies', titulo: 'marca', desc: 'Logo, cores e textos da Academy de cada cliente. A marca do cliente nunca aparece no painel.', colunas: ['environment_name', 'organization_id'],
  campos: [{ k: 'organization_id', n: 'Organização', t: 'select', aux: 'orgs' }, { k: 'environment_name', n: 'Nome da Academy' }, { k: 'welcome_title', n: 'Título de boas-vindas' },
    { k: 'welcome_message', n: 'Mensagem de boas-vindas', t: 'area' }, { k: 'logo_light_url', n: 'Logo (fundo claro)', t: 'imagem' }, { k: 'logo_dark_url', n: 'Logo (fundo escuro)', t: 'imagem' },
    { k: 'favicon_url', n: 'Ícone da aba', t: 'imagem' }, { k: 'banner_url', n: 'Banner', t: 'imagem' }, cor('primary_color', 'Cor principal'), cor('secondary_color', 'Cor secundária'),
    cor('accent_color', 'Cor de destaque'), cor('background_color', 'Fundo'), cor('surface_color', 'Cartões'), cor('text_color', 'Texto'), cor('dark_background_color', 'Fundo (modo escuro)'),
    cor('dark_surface_color', 'Cartões (modo escuro)'), cor('dark_text_color', 'Texto (modo escuro)'), { k: 'heading_font', n: 'Fonte dos títulos' }, { k: 'body_font', n: 'Fonte do texto' }] };

const membros: Aba = { col: 'membros', n: 'Membros', titulo: 'membro', desc: 'Pessoas com acesso a cada Academy (até 27/11).', colunas: ['nome', 'email', 'organization_id', 'role'],
  filtro: { k: 'organization_id', n: 'Organização', aux: 'orgs', vazio: 'Todas as organizações' },
  campos: [{ k: 'nome', n: 'Nome' }, { k: 'email', n: 'E-mail' }, { k: 'organization_id', n: 'Organização', aux: 'orgs' }, { k: 'role', n: 'Papel' }, { k: 'is_active', n: 'Ativo', t: 'check' }, { k: 'created_at', n: 'Desde', t: 'datahora' }] };

const convites: Aba = { col: 'convites_org', n: 'Convites', titulo: 'convite', desc: 'Convites enviados às organizações (até 27/11).', colunas: ['email', 'organization_id', 'role', 'status'],
  campos: [{ k: 'email', n: 'E-mail' }, { k: 'organization_id', n: 'Organização', aux: 'orgs' }, { k: 'role', n: 'Papel' }, { k: 'status', n: 'Situação' }, { k: 'expires_at', n: 'Vence em', t: 'datahora' }] };

const metricas: Aba = { col: 'metricas', n: 'Métricas do site', titulo: 'evento', desc: 'Cliques e visitas registrados pelo site antigo (até 27/11).', colunas: ['type', 'product_title', 'source', 'created_at'],
  campos: [{ k: 'type', n: 'Tipo' }, { k: 'product_title', n: 'Item' }, { k: 'source', n: 'Origem' }, { k: 'value', n: 'Valor' }, { k: 'created_at', n: 'Quando', t: 'datahora' }] };

export const Eventos = () => <Colecao titulo="Eventos" desc="Agenda de eventos do site." abas={[eventos]} />;
export const Materiais = () => <Colecao titulo="Materiais para download" desc="E-books, guias e modelos do site." abas={[materiais]} />;
export const Cursos = () => <Colecao titulo="Cursos da Academy" desc="Catálogo, categorias, módulos e aulas." abas={[cursos, categorias, modulos, aulas]} />;
export const Liberacoes = () => <Colecao titulo="Quem vê cada curso" desc="O que cada cliente enxerga na Academy dele, e quem se matriculou." abas={[catalogo, matriculas]} />;
export const Clientes = () => <Colecao titulo="Clientes" desc="Organizações, domínios e marca de cada Academy." abas={[orgs, dominios, marcas]} />;
export const Pessoas = () => <Colecao titulo="Membros e convites" desc="Quem tem acesso a cada Academy." abas={[membros, convites]} />;
export const Metricas = () => <Colecao titulo="Métricas do site" desc="Histórico registrado pelo site antigo." abas={[metricas]} />;
