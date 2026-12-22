import { createFileRoute } from "@tanstack/react-router";
import { buildSeo } from "@/lib/seo";
import { PaginaLegal } from "@/components/site/PaginaLegal";
import { whatsappRafaelUrl } from "@/config/external-links";

export const Route = createFileRoute("/politica-editorial")({
  head: () => buildSeo({ title: "Política editorial | SíndicoLab", description: "Quem escreve no Portal SíndicoLab, como checamos lei e dado, como usamos inteligência artificial, como pedir correção e como separamos conteúdo de publicidade.", path: "/politica-editorial" }),
  component: PoliticaEditorial,
});

function PoliticaEditorial() {
  return (
    <PaginaLegal
      titulo="Política editorial"
      resumo="Os compromissos do Portal SíndicoLab com quem lê: autoria, checagem, correções e a separação entre conteúdo e publicidade."
      atualizada="22 de dezembro de 2026"
      secoes={[
        { id: "quem", t: "Quem escreve", c: <p>Os textos são assinados pela Redação SíndicoLab ou por colunistas e convidados, que assinam com o próprio nome. A opinião de quem assina uma coluna é de sua responsabilidade.</p> },
        { id: "checagem", t: "Como checamos", c: <>
          <p>Nos textos da Redação, lei, decreto e decisão são conferidos na fonte oficial, e o texto indica o artigo ou a origem. Número sem fonte não entra. Projeções e opiniões em textos assinados são de quem assina.</p>
          <p>Leis e entendimentos mudam. Confira a data de publicação ou de atualização da página.</p>
        </> },
        { id: "ia", t: "Uso de inteligência artificial", c: <p>Usamos ferramentas de inteligência artificial no apoio à redação, por exemplo para organizar informações, preparar rascunhos e revisar texto. As referências legais desses textos são conferidas na fonte antes da publicação, e a responsabilidade pelo conteúdo é do SíndicoLab.</p> },
        { id: "correcoes", t: "Correções", c: <p>Erros podem acontecer. Quando um erro é confirmado, o texto é corrigido e a data de atualização muda. Para pedir uma correção, envie o link, o trecho e a fonte pelo <a className="text-brand underline" href={whatsappRafaelUrl("Olá! Quero pedir uma correção em um texto do Portal SíndicoLab.")} target="_blank" rel="noopener noreferrer">WhatsApp do SíndicoLab</a>. A página de <a className="text-brand underline" href="/contato">contato</a> reúne os demais canais.</p> },
        { id: "publicidade", t: "Conteúdo e publicidade", c: <p>Publicidade é separada do conteúdo. Banners e links de patrocinadores são identificados e não influenciam a escolha nem o tratamento das pautas. A presença de um anunciante não significa recomendação do SíndicoLab.</p> },
        { id: "limites", t: "O que o conteúdo não substitui", c: <p>O conteúdo é informativo. Ele não substitui a orientação de um advogado, contador ou engenheiro para o caso concreto do seu condomínio, que tem convenção e regimento próprios.</p> },
      ]}
    />
  );
}
