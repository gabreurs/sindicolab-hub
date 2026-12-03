# Painel único do SíndicoLab (proposta)

Hoje existem dois painéis:
- `/admin` (React, do Lovable): fala com o Supabase do Rafael, que está suspenso.
- `/portal/painel` (PHP + SQLite): é o que faz o portal funcionar.

A proposta é ter **um painel só, em `/painel`**, com o menu abaixo. O `/admin` vira um redirecionamento para ele.

## O que existe no /admin hoje

| Grupo no /admin | Telas | Onde estão os dados |
|---|---|---|
| Início | Visão geral, Métricas | Supabase (`analytics_events`) |
| Portal (notícias) | Notícias, Categorias, Colunistas | Supabase (`portal_*`). **Não é mais usado:** o portal lê do painel novo. É daqui que vem a confusão de "dois painéis". |
| Conteúdo do site | Materiais para download, Artigos, Eventos | Supabase (`site_articles` e outras) + storage de arquivos |
| Academy (cursos) | Catálogo (cursos, módulos, aulas), Quem vê cada curso, Marca das Academies | Supabase (`courses`, `course_modules`, `course_lessons`, `organization_course_catalog`, `organization_branding`) |
| Clientes e acessos | Organizações, Domínios, Usuários e permissões, Convites | Supabase (`organizations`, `organization_domains`, `organization_memberships`, `organization_invites`) |
| Sistema | Operacional (orgs suspensas, cursos em rascunho, domínios) | Supabase |

O `/empresa` é o painel de cada cliente da Academy: membros, convites, solicitações, CSV, marca e domínio. Ele **continua separado**, porque quem usa é o cliente, não a equipe SíndicoLab.

## Menu do painel único

Cada grupo tem no máximo quatro telas. A ordem segue o uso do dia a dia: o que se mexe toda semana fica em cima.

1. **Início:** números do portal, cursos e clientes, avisos (contrato de banner vencendo, convite pendente) e atalhos.
2. **Portal:** Matérias · Editorias e autores · Banners (com AdSense) · Relatórios. *Já está pronto.*
3. **Site:** Materiais para download · Artigos · Eventos.
4. **Academy:** Cursos (cursos, módulos e aulas numa tela só) · Quem vê cada curso · Marca das Academies.
5. **Clientes:** Organizações, que abrem uma ficha com domínios, assentos, membros e convites da org. Hoje isso fica espalhado em quatro telas.
6. **Sistema:** Equipe do painel (papéis) · Operacional · Métricas do site.

Os papéis do painel continuam: admin, editor, redação e mídia. Cada um vê só o seu grupo; por exemplo, a mídia vê Banners e Relatórios.

## Como liga no Supabase

- Site, Academy e Clientes continuam no Supabase do Rafael, porque a Academy e o login dependem dele.
- O painel fala com ele **pelo servidor PHP**. A `service_role` fica em `portal-dados/`, fora do site, e nunca vai para o navegador, como a regra do Lovable já mandava.
- Enquanto o Supabase estiver suspenso, essas telas mostram o aviso "Supabase fora do ar" e o resto do painel funciona normal.
- Os uploads de arquivo (materiais, capas de curso) vão em base64, como as imagens do portal, porque o WAF do cPanel recusa upload binário.

## Ordem de produção

1. Reorganizar o menu e criar `/painel`, com `/portal/painel` e `/admin` redirecionando para ele. Tirar do `/admin` as telas de notícias, que estão mortas.
2. Site: materiais, artigos e eventos.
3. Clientes: a ficha da organização.
4. Academy: cursos, distribuição e marca.
5. Sistema e Início com os números de tudo.

As etapas 2 a 5 só conseguem gravar quando o Supabase voltar e o Rafael passar a `service_role`. A tela fica pronta antes.
