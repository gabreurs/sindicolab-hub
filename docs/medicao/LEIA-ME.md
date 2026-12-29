# Medição do SíndicoLab

`public/portal-app/medicao.js` põe os eventos na dataLayer; o Tag Manager (GTM-NTVMM7D5) manda para o GA4 (G-FW118MXTN3).
Todo evento leva `tipo_pagina` e `editoria`; os de matéria levam também `autor` (nome publicado). Nunca há dado de visitante.

| evento | quando dispara | parâmetros | conversão |
|---|---|---|---|
| anunciar_clique | WhatsApp com número e texto "anunciar"/"patrocin" | local | sim |
| whatsapp_clique | outro WhatsApp com número | local | sim |
| grupo_clique | grupo de síndicos (chat.whatsapp.com) | local | sim |
| newsletter_clique | link do Substack | local | sim |
| material_baixado | pdf, docx, xlsx, zip ou link de download | arquivo, local | sim |
| quero_sindico_clique | quero1sindico.com | local | sim |
| cadastrar_sindico_clique | quero1sindico.com/cadastro | local | sim |
| curso_compra_clique | link da Kiwify | curso, local | sim |
| evento_inscricao_clique | Sympla ou botão "Inscreva-se" do evento | evento_nome, local | sim |
| contato_clique | e-mail ou telefone (sem o endereço) | destino, local | |
| rede_social_clique | Instagram, YouTube, LinkedIn, Facebook | rede, local | |
| share | compartilhar no WhatsApp/LinkedIn/Facebook/X ou copiar link | method, content_type, item_id | |
| banner_visto / banner_clique | mesmos momentos da contagem do painel | anunciante, posicao, peca | |
| patrocinador_visto / patrocinador_clique | logo de patrocinador | anunciante | |
| materia_lida | 15 s na matéria ou metade do texto | materia, autor | |
| materia_concluida | fim do texto na tela, após 10 s | materia, autor | |
| ouvir_materia | começou a ouvir | materia, autor | |
| explorar_aberto | abriu o botão Explorar | | |
| sugestao_vista | a sugestão da matéria apareceu | sugestao | |
| sugestao_clique | clique na sugestão que leva a uma página do site (as de fora contam no evento próprio, com local = sugestao) | sugestao | |
| busca_sem_resultado | busca do portal sem resultado | termo | |
| pagina_404 | página não encontrada do portal | tipo_erro, materia (caminho) | |
| cookies_escolha | aceitou ou recusou | escolha | |
| pagina_virtual | troca de página no site React (vira `page_view`) | pagina_url, pagina_titulo | |

`local`: sugestao, explorar, menu, cabecalho, rodape, compartilhar, patrocinadores, lateral, materia, conteudo.

## Regenerar e importar

1. `py docs/medicao/gera-gtm.py` regrava `gtm-sindicolab.json`.
2. No Tag Manager: Administrador > Importar contêiner > escolher o arquivo > espaço de trabalho atual > **Substituir**.
   (Mesclar deixaria as três tags antigas, de outro nome, contando em dobro. Se alguém criou algo à mão no contêiner, conferir antes.)
3. Conferir em Visualizar e depois Publicar.

## No GA4 (uma vez)

- Fluxo de dados > Medição otimizada > em "Visualizações de página", **desligar** "mudanças com base em eventos do histórico": o site React já manda `page_view` e contaria em dobro.
- Marcar como evento principal os da coluna "conversão".
- Criar dimensões personalizadas (escopo de evento) para os parâmetros que forem para relatório: tipo_pagina, editoria, autor, local, anunciante, posicao, peca, materia, curso, evento_nome, arquivo, destino, rede, sugestao, escolha, termo, tipo_erro.
