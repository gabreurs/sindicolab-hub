import { createFileRoute } from "@tanstack/react-router";
import { buildSeo } from "@/lib/seo";
import { PaginaLegal } from "@/components/site/PaginaLegal";
import { EXTERNAL_LINKS, whatsappRafaelUrl } from "@/config/external-links";

export const Route = createFileRoute("/contato")({
  head: () => buildSeo({ title: "Contato | SíndicoLab", description: "Fale com o SíndicoLab para anunciar, enviar pauta ou pedir correção, tirar dúvidas sobre a Academy ou tratar dos seus dados pessoais.", path: "/contato" }),
  component: Contato,
});

const Fora = ({ href, children }: { href: string; children: string }) => (
  <a className="text-brand underline" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);
const Whats = ({ mensagem, children }: { mensagem: string; children: string }) => (
  <p><a href={whatsappRafaelUrl(mensagem)} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-brand">{children}</a></p>
);

function Contato() {
  return (
    <PaginaLegal
      titulo="Contato"
      resumo="Escolha o assunto e fale com o SíndicoLab. O atendimento direto é pelo WhatsApp."
      secoes={[
        { id: "anunciar", t: "Anunciar e patrocinar", c: <>
          <p>Para anunciar no Portal SíndicoLab ou apoiar um projeto, conte qual é a sua empresa e o que você quer divulgar.</p>
          <Whats mensagem="Olá, Rafael! Quero anunciar no Portal SíndicoLab.">Falar sobre anúncios</Whats>
        </> },
        { id: "pautas", t: "Pautas e correções", c: <>
          <p>Sugira um tema, envie uma informação ou aponte um erro. Em pedidos de correção, envie o link da página, o trecho e, se tiver, a fonte. Veja também a <a className="text-brand underline" href="/politica-editorial">política editorial</a>.</p>
          <Whats mensagem="Olá! Quero sugerir uma pauta ou pedir uma correção no Portal SíndicoLab.">Falar com a redação</Whats>
        </> },
        { id: "academy", t: "Academy e cursos", c: <>
          <p>Dúvidas sobre cursos, acesso à sua conta ou uma Academy para a sua empresa ou administradora.</p>
          <Whats mensagem="Olá! Tenho uma dúvida sobre a SíndicoLab Academy.">Falar sobre a Academy</Whats>
        </> },
        { id: "privacidade", t: "Privacidade e dados pessoais", c: <>
          <p>Para pedir acesso, correção ou exclusão dos seus dados, como prevê a LGPD. Os detalhes estão na <a className="text-brand underline" href="/politica-de-privacidade">política de privacidade</a>.</p>
          <Whats mensagem="Olá! Quero falar sobre os meus dados pessoais no SíndicoLab.">Falar sobre privacidade</Whats>
        </> },
        { id: "canais", t: "Redes, comunidade e newsletter", c: <ul>
          <li><Fora href={EXTERNAL_LINKS.SUBSTACK}>Newsletter no Substack</Fora></li>
          <li><Fora href={EXTERNAL_LINKS.INSTAGRAM}>Instagram</Fora></li>
          <li><Fora href={EXTERNAL_LINKS.YOUTUBE}>Canal no YouTube</Fora></li>
          <li><Fora href={EXTERNAL_LINKS.WHATSAPP_GROUP}>Grupo de síndicos no WhatsApp</Fora></li>
        </ul> },
      ]}
    />
  );
}
