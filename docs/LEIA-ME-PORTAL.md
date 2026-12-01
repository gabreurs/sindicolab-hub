# Portal SíndicoLab

O `/portal` é um site em PHP dentro do mesmo `public_html`, separado do app React. O `.htaccess` da raiz manda todo `/portal/...` que não é arquivo para `public/_portal/index.php`.

## Onde fica cada coisa
- `public/_portal/index.php`: o roteador, com as rotas abaixo.
- `public/_portal/app/`: o código. O `.htaccess` desta pasta bloqueia o acesso direto.
  - `boot.php`: configuração, banco e utilitários.
  - `dados.php`: consultas.
  - `anuncios.php`: posições, formatos e inventário de banners.
  - `componentes.php`: cabeçalho, rodapé e cartões.
  - `paginas/`: página inicial, matéria, listas, autores, 404, sitemap e feed.
  - `registro.php`: contagem de exibições, cliques e leituras.
  - `esquema.sql`: as tabelas.
  - `semente.json`: carga inicial.
- `public/_portal/assets/`: `portal.css` e `portal.js`.
- `public/_portal/marcas/`: logos dos patrocinadores.
- `public/_portal/acervo/`: capas vindas do storage do Supabase.

## Banco
- É um SQLite em `/home/<conta>/portal-dados/portal.db`, **fora do public_html**. Nenhum envio de arquivos apaga o banco.
- Na primeira visita, o banco é criado e carregado com `semente.json`:
  - as 24 matérias que estavam no Supabase em 27/11/2026, mais as 2 notícias de eventos;
  - as 17 editorias;
  - os patrocinadores que já estavam no portal.
- Para gerar a semente de novo: `py -I scripts/gerar-semente-portal.py`.
- As matérias de exemplo do Lovable estão marcadas com `origem = 'exemplo'`.
- Uma cópia de segurança diária fica em `portal-dados/copias/`, com as 14 últimas.

## Rotas
- `/portal`: página inicial.
- `/portal/noticia/:slug`: matéria.
- `/portal/categoria/:slug`: editoria, com `/pagina/N` para paginar.
- `/portal/autor/:slug` e `/portal/autores`.
- `/portal/ultimas` e `/portal/busca?q=`.
- `/portal/sitemap.xml` e `/portal/feed.xml`.
- `/portal/api/pecas`: inventário de banners (JSON).
- `/portal/api/registro`: contagem (POST).
- Endereços antigos com 301:
  - `/portal/:slug` → `/portal/noticia/:slug`;
  - `/portal/colunistas` → `/portal/autores`;
  - `/portal/colunista/:slug` → `/portal/autor/:slug`;
  - `/portal?q=` → `/portal/busca?q=`.

## Banners
- Posições:
  - `topo`: em todas as páginas; acompanha a rolagem no celular e no tablet;
  - `home-lateral`, `home-meio` e `home-fim`;
  - `materia-meio` (depois do 3º parágrafo) e `materia-lateral`;
  - `lista-lateral`.
- Cada posição sorteia por peso e, quando tem mais de uma peça, faz rodízio a cada 8 s. A mesma marca não abre em dois espaços da mesma página.
- A exibição conta quando metade da peça fica 1 s na tela. O clique conta quando alguém clica.
- Robôs não contam, e a equipe com o cookie `sl_equipe=1` também não. Nenhum IP é gravado.

## Testar no computador
```
npm run build
php -S localhost:4320 -t dist scripts/servidor-local.php
```
O banco local fica em `./portal-dados/`, que está no `.gitignore`.
