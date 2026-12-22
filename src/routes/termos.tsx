import { createFileRoute } from "@tanstack/react-router";
import { buildSeo } from "@/lib/seo";
import { PaginaLegal } from "@/components/site/PaginaLegal";
import { whatsappRafaelUrl } from "@/config/external-links";

export const Route = createFileRoute("/termos")({
  head: () => buildSeo({ title: "Termos de uso | SíndicoLab", description: "Regras de uso do site, do Portal SíndicoLab, dos materiais gratuitos e da SíndicoLab Academy.", path: "/termos" }),
  component: Termos,
});

function Termos() {
  return (
    <PaginaLegal
      titulo="Termos de uso"
      resumo="As regras para usar o site do SíndicoLab, o portal, os materiais para download e a SíndicoLab Academy. Ao usar qualquer um deles, você concorda com estes termos."
      atualizada="7 de dezembro de 2026"
      secoes={[
        { id: "servicos", t: "O que o SíndicoLab oferece", c: <p>Conteúdo editorial sobre o mercado condominial (Portal SíndicoLab), materiais gratuitos para download, eventos e cursos online na SíndicoLab Academy, inclusive em Academies de empresas e administradoras parceiras.</p> },
        { id: "conteudo", t: "Conteúdo informativo", c: <>
          <p>Matérias, respostas e materiais têm caráter informativo e são escritos a partir da legislação e de fontes citadas. Eles não substituem a orientação de um advogado, contador ou engenheiro para o caso concreto do seu condomínio, que tem convenção e regimento próprios.</p>
          <p>Opiniões de colunistas e convidados são de responsabilidade de quem assina.</p>
        </> },
        { id: "materiais", t: "Materiais gratuitos", c: <p>Você pode baixar, imprimir, adaptar e usar os modelos, checklists e guias no seu condomínio ou na sua empresa. Não é permitido vendê-los nem republicá-los como se fossem seus. Ao compartilhar, mantenha a indicação do SíndicoLab.</p> },
        { id: "conta", t: "Conta na Academy", c: <ul>
          <li>A conta é pessoal: não compartilhe sua senha.</li>
          <li>O acesso a cada curso depende de compra, liberação pela sua organização ou matrícula feita pelo SíndicoLab.</li>
          <li>Comentários e avaliações devem ser respeitosos. Conteúdo ofensivo, ilegal ou de propaganda pode ser removido, e a conta, suspensa.</li>
          <li>As aulas são para uso pessoal: não é permitido gravar, copiar ou distribuir o conteúdo dos cursos.</li>
        </ul> },
        { id: "propriedade", t: "Propriedade intelectual", c: <p>Marca, textos, cursos, imagens e o código do site pertencem ao SíndicoLab ou a quem os licenciou. Citar trechos com link para a fonte é bem-vindo; copiar matérias inteiras não é permitido.</p> },
        { id: "anuncios", t: "Anúncios e patrocínios", c: <p>O portal exibe banners de patrocinadores, sempre identificados como publicidade. A presença de um anunciante não significa recomendação do SíndicoLab sobre o produto ou serviço anunciado.</p> },
        { id: "links", t: "Links para outros sites", c: <p>O site tem links para plataformas de terceiros, como Substack, YouTube, Instagram, WhatsApp e páginas de compra de cursos. O uso desses serviços segue os termos de cada um.</p> },
        { id: "privacidade", t: "Privacidade", c: <p>O tratamento de dados pessoais está descrito na <a className="text-brand underline" href="/politica-de-privacidade">política de privacidade</a>.</p> },
        { id: "mudancas", t: "Mudanças e contato", c: <p>Estes termos podem mudar; a data no topo indica a última atualização. Dúvidas? Fale com a gente pelo <a className="text-brand underline" href={whatsappRafaelUrl("Olá! Tenho uma dúvida sobre os termos de uso do SíndicoLab.")} target="_blank" rel="noopener noreferrer">WhatsApp do SíndicoLab</a>.</p> },
      ]}
    />
  );
}
