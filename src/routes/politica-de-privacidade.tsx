import { createFileRoute } from "@tanstack/react-router";
import { buildSeo } from "@/lib/seo";
import { PaginaLegal } from "@/components/site/PaginaLegal";
import { whatsappRafaelUrl, EXTERNAL_LINKS } from "@/config/external-links";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => buildSeo({ title: "Política de privacidade | SíndicoLab", description: "Quais dados o SíndicoLab coleta no site, no portal, na newsletter e na Academy, para que usa, com quem compartilha e como você exerce seus direitos pela LGPD.", path: "/politica-de-privacidade" }),
  component: Privacidade,
});

const contato = <a className="text-brand underline" href={whatsappRafaelUrl("Olá! Quero falar sobre os meus dados pessoais no SíndicoLab.")} target="_blank" rel="noopener noreferrer">WhatsApp do SíndicoLab</a>;

function Privacidade() {
  return (
    <PaginaLegal
      titulo="Política de privacidade"
      resumo="Como o SíndicoLab trata os dados de quem visita o site, lê o portal, assina a newsletter ou estuda na Academy, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018)."
      atualizada="29 de dezembro de 2026"
      secoes={[
        { id: "quem", t: "Quem cuida dos seus dados", c: <p>O SíndicoLab, responsável pelo site sindicolab.com, pelo Portal SíndicoLab e pela SíndicoLab Academy, é o controlador dos dados descritos aqui. Para qualquer assunto sobre privacidade, fale com a gente pelo {contato}.</p> },
        { id: "quais", t: "Quais dados coletamos", c: <>
          <ul>
            <li><b>Navegação no site e no portal:</b> o portal conta quantas vezes cada matéria é lida e quantas vezes cada banner aparece e é clicado, por dia e por tipo de aparelho (computador, tablet ou celular). Essa contagem não identifica você.</li>
            <li><b>Newsletter:</b> o e-mail que você digita no formulário. A assinatura é concluída no Substack, plataforma da newsletter.</li>
            <li><b>SíndicoLab Academy:</b> nome, e-mail, senha (guardada de forma criptografada), cursos em que você se matriculou, progresso nas aulas e comentários e avaliações que você publicar. Se você entra pela Academy de uma empresa ou administradora, também registramos a qual organização você pertence.</li>
            <li><b>Pedidos de acesso e contato:</b> os dados que você mesmo envia, como nome, e-mail e mensagem.</li>
          </ul>
        </> },
        { id: "uso", t: "Para que usamos", c: <ul>
          <li>Dar acesso aos cursos, guardar seu progresso e emitir os relatórios da sua organização (execução do serviço que você contratou ou recebeu).</li>
          <li>Enviar a newsletter, se você assinou (consentimento, que pode ser retirado a qualquer momento pelo link de descadastro).</li>
          <li>Responder aos seus pedidos e mensagens.</li>
          <li>Medir audiência do portal e entregar relatórios de exibição aos anunciantes, sempre com números somados, sem identificar leitores (legítimo interesse).</li>
          <li>Manter a segurança do site e cumprir obrigações legais.</li>
        </ul> },
        { id: "cookies", t: "Cookies e armazenamento no navegador", c: <>
          <p>Para o site funcionar, usamos um cookie de sessão quando você entra na Academy (para manter você conectado) e o armazenamento local do navegador para guardar preferências, como o tamanho do texto e a sua escolha sobre cookies.</p>
          <p>Cookies de medição de audiência e de publicidade só entram com o seu aceite, no aviso que aparece no rodapé da tela. Antes do aceite, ou se você recusar, as ferramentas do Google ficam com o armazenamento negado: elas podem receber sinais técnicos da visita sem gravar cookies (modo de consentimento).</p>
          <p>A escolha fica guardada por até 12 meses. Para mudar quando quiser, use o botão abaixo ou o link "Preferências de cookies" no rodapé. Você também pode apagar ou bloquear cookies nas configurações do navegador.</p>
          <p><button type="button" onClick={() => window.slCookies?.()} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-brand">Preferências de cookies</button></p>
        </> },
        { id: "publicidade", t: "Publicidade e ferramentas do Google", c: <>
          <p>O site pode usar o Google AdSense para exibir anúncios, o Google Analytics para medir a audiência e o Google Tag Manager para administrar essas ferramentas.</p>
          <p>O Analytics registra o que acontece nas páginas: visitas, matérias lidas, cliques em links, arquivos baixados, buscas sem resultado e anúncios vistos ou clicados. Não enviamos a ele nome, e-mail ou telefone.</p>
          <ul>
            <li>Fornecedores terceirizados, inclusive o Google, usam cookies para veicular anúncios com base em visitas anteriores que você fez a este site e a outros sites.</li>
            <li>Com os cookies de publicidade, o Google e seus parceiros podem veicular anúncios para você com base nas suas visitas a este e a outros sites da internet.</li>
            <li>Terceiros podem colocar e ler cookies no seu navegador, ou usar web beacons e o endereço IP para coletar informações, como resultado da veiculação de anúncios neste site.</li>
          </ul>
          <p>Você pode desativar a publicidade personalizada nas <a className="text-brand underline break-words" href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Configurações de anúncios do Google</a> (google.com/settings/ads). Também é possível desativar cookies de publicidade personalizada de outros fornecedores em <a className="text-brand underline break-words" href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a>.</p>
          <p>Saiba <a className="text-brand underline break-words" href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">como o Google usa as informações de sites e apps que utilizam os serviços dele</a>.</p>
          <p>Os banners vendidos diretamente pelo SíndicoLab a patrocinadores são identificados como publicidade. O portal conta exibições e cliques deles em números somados, sem identificar você. Ao clicar em um anúncio, vale a política de privacidade do site de destino.</p>
        </> },
        { id: "compartilhamento", t: "Com quem compartilhamos", c: <ul>
          <li><b>Hospedagem e entrega do site:</b> o servidor onde o site fica e o serviço de rede que acelera e protege o acesso.</li>
          <li><b>Google:</b> dados de navegação tratados pelo Analytics, pelo Tag Manager e pelo AdSense, como descrito acima.</li>
          <li><b>Substack:</b> recebe o e-mail de quem assina a newsletter.</li>
          <li><b>Organização da sua Academy:</b> se você foi convidado por uma empresa ou administradora, ela vê seu nome, e-mail e progresso nos cursos dela.</li>
          <li><b>Autoridades:</b> quando houver obrigação legal ou ordem judicial.</li>
        </ul> },
        { id: "guarda", t: "Por quanto tempo guardamos", c: <p>Os dados da Academy ficam guardados enquanto sua conta existir. O e-mail da newsletter, até você se descadastrar. As contagens do portal são guardadas de forma agregada, sem dados pessoais. Quando um dado deixa de ser necessário, ele é apagado ou anonimizado, salvo quando a lei exigir a guarda.</p> },
        { id: "direitos", t: "Seus direitos", c: <>
          <p>Você pode pedir, a qualquer momento: confirmação de que tratamos seus dados, acesso a eles, correção, anonimização ou eliminação do que for desnecessário, portabilidade, informação sobre com quem compartilhamos e revogação do consentimento. É só falar com a gente pelo {contato}.</p>
          <p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
        </> },
        { id: "seguranca", t: "Segurança", c: <p>As senhas são guardadas criptografadas, o acesso ao site é feito por conexão segura (HTTPS) e só a equipe autorizada acessa o painel de administração.</p> },
        { id: "mudancas", t: "Mudanças nesta política", c: <p>Quando esta política mudar, a data no topo da página será atualizada. Mudanças relevantes também serão avisadas na newsletter ({EXTERNAL_LINKS.SUBSTACK.replace("https://", "")}).</p> },
      ]}
    />
  );
}
