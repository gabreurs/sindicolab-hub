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
- Cada posição mostra uma peça por página aberta, sorteada de novo a cada visita (mesmo mecanismo da UC): exclusiva > campanha do assunto da página > geral, por peso. A mesma peça e a mesma marca não se repetem na página.
- As faixas do meio da página inicial (`home-meio`, `home-fim`) ficam centradas com no máximo 970 px de largura (tamanho de billboard).
- A exibição conta quando metade da peça fica 1 s na tela. O clique conta quando alguém clica.
- Robôs não contam, e a equipe com o cookie `sl_equipe=1` também não. Nenhum IP é gravado.
- **Google AdSense:** em Banners, o admin salva o ID do editor (`ca-pub-…`). Isso grava o `/ads.txt` na raiz do site (e apaga quando o ID é tirado). Cada bloco de anúncio do AdSense entra como peça do tipo "Google AdSense" numa campanha (ex.: anunciante "Google AdSense"), com as posições marcadas, e disputa o espaço pelo peso como qualquer patrocinador. O script do Google só carrega quando uma peça dele é sorteada. Cliques dentro do anúncio do Google ficam só no relatório do AdSense.

## Testar no computador
```
npm run build
php -S localhost:4320 -t dist scripts/servidor-local.php
```
O banco local fica em `./portal-dados/`, que está no `.gitignore`.

## Painel (/portal/painel)
- O código fica em `painel-src/` (React + Tiptap) e é compilado por `npm run build:painel` (esbuild) em `public/_portal/assets/painel.js`. O `npm run build` já roda isso antes.
- O servidor fica em `public/_portal/app/painel/`:
  - `auth.php`: entrada, sessão, papéis e convites;
  - `api.php`: API em JSON;
  - `casca.php`: a página base do painel.
- A análise de SEO e de leitura (`painel-src/analise`) é a mesma do portal da UC.
- **Primeiro acesso:** enquanto ninguém tem conta, o painel pede o código que está em `portal-dados/ativacao.txt`, fora do public_html. Quem usar o código vira admin, e o arquivo é apagado.
- **Equipe:** o painel não envia e-mail. O convite é um link de 7 dias, que se copia e manda pelo WhatsApp.
- **Papéis:**
  - `admin`: tudo;
  - `editor`: matérias, editorias e banners;
  - `redacao`: só matérias;
  - `midia`: banners e números.
- **Imagens:** ficam em `portal-dados/midia/AAAA/MM/` e são servidas por `/portal/m/...`. Vão em base64 dentro do JSON (ação `imagem64`), porque o firewall do cPanel recusa upload binário com erro 406.
- Quem entra no painel recebe o cookie `sl_equipe=1` e deixa de contar nas exibições e leituras.
