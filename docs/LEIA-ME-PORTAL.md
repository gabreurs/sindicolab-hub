# SíndicoLab — Portal novo (Studio Marqo)

## O que mudou nesta dist
- **/portal** agora abre o Portal novo (pasta `portal-app/`), lendo as mesmas tabelas do Supabase:
  `portal_posts`, `portal_categories`, `portal_authors` e `site_articles`.
- Endereços mantidos: `/portal`, `/portal/noticia/:slug`, `/portal/categoria/:slug`,
  `/portal/colunistas`, `/portal/colunista/:slug`, busca em `/portal?q=`.
  O endereço antigo `/portal/:slug` redireciona para `/portal/noticia/:slug`, e `/noticias` vai para `/portal`.
- O resto do site (home, Academy, login, admin, cursos, eventos, materiais) continua igual.
- Transições: barra âmbar no topo em toda troca de página do site; o portal tem loading de marca na primeira abertura.
- Se o Supabase não responder, o portal mostra a cópia do banco feita a partir do backup de 27/11/2026
  (6 notícias + 16 artigos, com as capas do armazenamento em `portal-app/media/`), mais as 2 notícias de eventos do código.
- Links antigos da home como `/portal#gestao` abrem a editoria correspondente.

## ATENÇÃO: banco do site fora do ar (27/11/2026)
O endereço `amvevyexbxqekhaycwvi.supabase.co`, usado pelo site inteiro (portal, Academy, login), não existe mais no DNS.
Para religar: pegar no Supabase a "Project URL" e a "Publishable key" do projeto certo e trocar em
`portal-app/app.js` (CONFIG). O resto do site (Academy/login) precisa de um build novo do código-fonte.

## Arquivos alterados em relação à dist original
- `index.html` — uma linha nova: `<script src="/portal-app/nav.js">` (transições + ponte para o portal).
- `.htaccess` — bloco "Portal novo" com 2 regras de rota.
- `portal-app/` — pasta nova (o portal inteiro).

## Como publicar na Hostinger
1. Gerenciador de Arquivos → `public_html` do sindicolab.com.br.
2. Faça um backup (baixe o conteúdo atual).
3. Envie o conteúdo do zip, substituindo os arquivos. Confira que o `.htaccess` foi junto (arquivo oculto).
4. Abra sindicolab.com.br/portal em aba anônima.

## Onde editar
- Textos e links dos banners e patrocinadores: `portal-app/app.js`, blocos `LB`, `MPU`, `NATIVES` e `SPONSOR_URL`.
- Agenda e podcasts do portal: `EVENTS` e `PODS` no mesmo arquivo.
- Depois de editar `app.js` ou `app.css`, troque o `?v=` no `portal-app/index.html`, porque o servidor guarda esses arquivos em cache por 1 ano.
