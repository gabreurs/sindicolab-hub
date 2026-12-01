// Copiado do portal da Universidade Condominial (Studio Marqo), só com o domínio trocado.
// Português: frases, palavras, raízes, palavras de transição e voz passiva. Sem dependências; roda no navegador e no servidor.

export const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "");
export const norma = (t: string) => semAcento(t.toLowerCase());
export const palavras = (t: string) => t.match(/[\p{L}\p{N}]+(?:[-'’.,/](?=[\p{L}\p{N}])[\p{L}\p{N}]+)*/gu) || [];
const lista = (t: string) => new Set(norma(t).trim().split(/\s+/));

/** Palavras que não carregam assunto (artigos, preposições, pronomes, auxiliares, advérbios comuns). */
export const VAZIAS = lista(`
a o as os um uma uns umas ao aos à às de do da dos das dum duma em no na nos nas num numa nuns numas por pelo pela pelos pelas para pra pro pros pras com sem sob sobre
entre até após ante contra desde durante perante conforme segundo mediante exceto salvo e ou mas nem que se porque pois como quando onde enquanto embora porém contudo
todavia entretanto logo portanto caso também já ainda só somente apenas mesmo mesma mesmos mesmas tão tanto tanta tantos tantas mais menos muito muita muitos muitas pouco
pouca poucos poucas bem mal assim aqui ali lá aí então depois antes agora sempre nunca não sim talvez eu tu ele ela nós vós eles elas você vocês me te lhe lhes nos vos
mim ti si comigo contigo consigo conosco meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa nossos nossas dele dela deles delas este esta estes estas
esse essa esses essas aquele aquela aqueles aquelas isto isso aquilo neste nesta nestes nestas nesse nessa nesses nessas naquele naquela deste desta destes destas desse
dessa desses dessas daquele daquela daqueles daquelas disto disso daquilo quem qual quais cujo cuja cujos cujas quanto quanta quantos quantas algum alguma alguns algumas
nenhum nenhuma todo toda todos todas outro outra outros outras cada qualquer quaisquer vários várias certo certa certos certas tal tais ser é são era eram foi foram fui
será serão seria seriam seja sejam fosse fossem sido sendo sou somos estar está estão estava estavam esteve estiveram estará estarão esteja estejam estou estamos ter tem
têm tinha tinham teve tiveram terá terão tenha tenham tendo tenho temos haver há havia houve haja ir vai vão vou vamos ia foram poder pode podem podia pôde puder possa
possam posso podemos dever deve devem devia devo fazer faz fazem fez feito fazendo faça façam dar dá dão deu etc ex via um dois três aos pela através dentro fora cerca
meio lado além aquém acima abaixo perto longe frente atrás junto
`);

/* ── frases ── */
const ABREV = /\b(?:arts?|inc|al|par|n|nº|no|sr|sra|srs|sras|dr|dra|drs|prof|profa|exmo|exma|av|r|pág|pag|págs|p|ex|etc|obs|fig|cap|vol|ed|tel|cel|min|máx|aprox|ltda|cia|sto|sta|jan|fev|mar|abr|jun|jul|ago|set|out|nov|dez|km|cf|vs|des|rel|resp|proc)\.$/i;
/** Divide um trecho (um parágrafo, um item de lista) em frases. */
export function frases(t: string): string[] {
  const s = t.replace(/\s+/g, " ").trim();
  if (!s) return [];
  const r: string[] = [];
  let ini = 0;
  for (let i = 0; i < s.length; i++) {
    if (!/[.!?…]/.test(s[i])) continue;
    let j = i + 1;
    while (j < s.length && /[.!?…"”'’)\]»]/.test(s[j])) j++;
    if (j < s.length && s[j] !== " ") continue; // 1.336, site.com
    const antes = s.slice(ini, i + 1), prox = s.slice(j + 1, j + 2);
    if (s[i] === "." && j === i + 1 && (ABREV.test(antes) || /(?:^|\s)\p{Lu}\.$/u.test(antes))) continue;
    if (prox && !/[\p{Lu}\p{N}"“'‘(«¿¡\-–—•]/u.test(prox)) continue; // continua em minúscula
    r.push(s.slice(ini, j).trim());
    ini = j + 1;
    i = j;
  }
  const f = s.slice(ini).trim();
  if (f) r.push(f);
  return r.filter((x) => palavras(x).length);
}

/* ── raiz: junta plural, gênero e flexões comuns ── */
export function raiz(p: string): string {
  let w = norma(p);
  if (w.length <= 3 || /\d/.test(w)) return w;
  const troca = (re: RegExp, por: string, min: number) => {
    if (re.test(w)) {
      const n = w.replace(re, por);
      if (n.length >= min) return (w = n), true;
    }
    return false;
  };
  // plural
  if (w.endsWith("s") && !/(?:onibus|lapis|simples|atras|apos|mais|menos|pires|virus|bonus)$/.test(w))
    troca(/oes$/, "ao", 3) || troca(/aes$/, "ao", 3) || troca(/ais$/, "al", 4) || troca(/eis$/, "el", 4) || troca(/ois$/, "ol", 4) || troca(/ns$/, "m", 3) || troca(/([rzs])es$/, "$1", 3) || troca(/is$/, "il", 4) || troca(/s$/, "", 3);
  // advérbio, grau
  troca(/amente$/, "o", 4) || troca(/mente$/, "", 4);
  // verbos e nomes de ação
  troca(/(?:ariamos|eriamos|iriamos|assemos|essemos|issemos)$/, "", 4) ||
    troca(/(?:ando|endo|indo|aram|eram|iram|avam|arao|erao|irao|ariam|eriam|iriam|assem|essem|issem|aria|eria|iria|asse|esse|isse)$/, "", 4) ||
    troca(/(?:acao|icao|ucao)$/, "", 4) ||
    troca(/(?:amento|imento)$/, "", 4) ||
    troca(/(?:adora?|edora?|idora?)$/, "", 4) ||
    troca(/(?:ada|ado|ida|ido)$/, "", 4) ||
    troca(/(?:avel|ivel)$/, "", 4) ||
    troca(/(?:amos|emos|imos|arem|erem|irem)$/, "", 4) ||
    troca(/(?:ava|ara|era|ira|ou|eu|iu|ar|er|ir|am|em)$/, "", 4);
  // gênero e vogal final
  troca(/[aeo]$/, "", 3);
  return w.replace(/c$/, "c").replace(/qu$/, "c").replace(/gu$/, "g").replace(/ç/g, "c");
}

/* ── transição ── */
const T1 = lista(`
ademais afinal aliás analogamente anteriormente assim atualmente certamente comparativamente concluindo consequentemente conseguintemente contrariamente contudo decerto depois
destarte diferentemente efetivamente embora enfim enquanto então entretanto entrementes especialmente especificamente eventualmente evidentemente exemplificando finalmente
frequentemente geralmente gradualmente hoje igualmente imediatamente incontestavelmente indiscutivelmente indubitavelmente infelizmente felizmente inicialmente inclusive
inquestionavelmente já lembrando logo mas naturalmente normalmente notavelmente novamente obviamente ocasionalmente ora outrossim paralelamente particularmente pois porém
porquanto porque portanto posteriormente precisamente previamente primeiramente primeiro segundo terceiro principalmente provavelmente quando raramente realmente recentemente
resumindo salvo semelhantemente sempre senão seguidamente sequencialmente similarmente simultaneamente sobretudo também tampouco todavia tranquilamente ultimamente
subsequentemente ulteriormente ainda inversamente similar apesar conforme caso consoante porventura quiçá simplesmente supostamente teoricamente talvez basicamente
resumidamente sinteticamente claramente certo claro antes agora enquanto onde nem quer seja ou
`);
// sozinhas, estas não ligam ideias
["ou", "onde", "nem", "quer", "seja", "certo", "claro", "sempre", "segundo", "primeiro", "terceiro", "normalmente", "realmente", "tranquilamente", "similar", "simplesmente", "supostamente", "ora", "agora", "antes", "hoje", "salvo", "decerto", "teoricamente", "naturalmente", "ja", "quando", "ainda", "depois", "caso", "talvez", "infelizmente", "felizmente", "raramente", "frequentemente", "previamente", "recentemente", "imediatamente", "ultimamente", "precisamente", "provavelmente", "geralmente", "tambem", "claramente"].forEach((x) => T1.delete(x));
const T2 = `
a fim de|a menos que|a não ser que|a partir de|a partir daí|a princípio|a propósito|a saber|a seguir|acima de tudo|além de|além disso|além do mais|além do que|ao contrário|ao final|ao fim|ao invés de|ao longo de|ao mesmo tempo|ao passo que|ao todo|aos poucos|apesar de|apesar disso|apesar de tudo|
assim como|assim que|assim sendo|até agora|até aqui|até hoje|até que|até então|bem como|cada vez que|caso contrário|com a finalidade de|com base em|com certeza|com efeito|com esse objetivo|com este objetivo|com isso|com o fim de|com o intuito de|com o objetivo de|com o propósito de|com o tempo|com relação a|com toda a certeza|como resultado|como se|como por exemplo|como consequência|como conclusão|como já dito|como vimos|
da mesma forma|da mesma maneira|de acordo com|de agora em diante|de fato|de forma que|de maneira que|de modo que|de modo geral|de forma geral|de maneira geral|de outra forma|de outro modo|de qualquer forma|de qualquer maneira|de qualquer modo|de repente|de tal forma que|de tempos em tempos|de todo modo|de um lado|dentre|depois de|depois disso|depois que|desde que|desde então|desse modo|dessa forma|dessa maneira|deste modo|desta forma|desta maneira|devido a|devido ao|devido à|diante disso|diante de|do contrário|do mesmo modo|do mesmo jeito|dado que|é por isso que|
em adição|em alguns casos|em breve|em comparação|em conclusão|em consequência|em contrapartida|em contraste|em decorrência|em geral|em linhas gerais|em muitos casos|em outras palavras|em outros casos|em outros termos|em particular|em primeiro lugar|em princípio|em função de|em razão de|em razão disso|em relação a|em resumo|em resultado|em segundo lugar|em seguida|em síntese|em suma|em terceiro lugar|em todo caso|em último lugar|em vez de|em vez disso|em virtude de|em virtude disso|em vista disso|enquanto isso|entre outros|entre outras|então é|eis por que|
por causa de|por causa disso|por certo|por conseguinte|por consequência|por enquanto|por esse motivo|por este motivo|por esta razão|por essa razão|por exemplo|por fim|por isso|por mais que|por outro lado|por outras palavras|por sua vez|por tudo isso|por último|por um lado|por vezes|para concluir|para começar|para isso|para que|para resumir|para tanto|para terminar|para ilustrar|para finalizar|posto que|pouco a pouco|primeiro de tudo|principalmente quando|quanto a|quanto mais|quer dizer|quando se trata de|
isto é|ou seja|ou melhor|na prática|na realidade|na verdade|na maioria das vezes|na mesma linha|na medida em que|à medida que|à proporção que|às vezes|nesse caso|neste caso|nesse contexto|neste contexto|nesse sentido|neste sentido|nessa hora|nesse ponto|nesse momento|neste momento|não obstante|não só|não apenas|mas também|no caso de|no entanto|no fim|no fim das contas|no final das contas|no geral|no momento em que|no que diz respeito a|no que se refere a|nos casos em que|com isso em mente|mais adiante|mais tarde|mais uma vez|mesmo assim|mesmo que|mesmo quando|muitas vezes|
sem dúvida|sem embargo|sempre que|se bem que|sendo assim|sob o mesmo ponto de vista|só para ilustrar|só que|tal como|tanto quanto|tanto como|tendo em vista|tendo em mente|toda vez que|todas as vezes que|tudo isso|uma vez que|uma vez|um exemplo|via de regra|vale lembrar|vale destacar|vale ressaltar|vale dizer|visto que|já que|logo após|logo depois|logo que|contanto que|conforme visto|contudo isso|em outras situações|nesses casos|nestes casos|desse jeito|por essas razões|em todos os casos|afinal de contas|ainda assim|ainda mais|ainda que|antes de|antes que|antes disso|após isso|assim também|com o passar do tempo|como já mencionado|e por isso|por consequência disso|ou então|por aí|quando isso acontece|seja como for|se não|se isso acontecer|nem sempre|para evitar|para esclarecer|para exemplificar|é importante|vamos supor|imagine que|suponha que|lembre-se|cabe destacar|cabe lembrar|convém
`
  .replace(/\n/g, "")
  .split("|")
  .map((x) => norma(x.trim()))
  .filter(Boolean);
["um exemplo", "tudo isso", "uma vez", "e importante", "convem", "vamos supor", "antes de", "quanto a", "entre outros", "entre outras", "por ai", "alem de", "diante de", "muitas vezes", "as vezes", "dentre", "em breve", "ate hoje", "ate aqui", "sempre que", "depois de", "depois que", "em funcao de", "com o tempo", "em geral"].forEach((x) => T2.includes(x) && T2.splice(T2.indexOf(x), 1));
const T2RE = new RegExp(`(?:^|[^\\p{L}])(?:${[...T2].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}])`, "u");
const PARES = [/(?:^|\W)se\W.+\Wentao\W/, /(?:^|\W)nao (?:so|apenas|somente)\W.+\Wmas (?:tambem|ainda)\W/, /(?:^|\W)tanto\W.+\W(?:quanto|como)\W/, /(?:^|\W)ora\W.+\Wora\W/, /(?:^|\W)seja\W.+\Wseja\W/, /(?:^|\W)quer\W.+\Wquer\W/, /(?:^|\W)ou\W.+\Wou\W/, /(?:^|\W)quanto mais\W.+\Wmais\W/];
export function temTransicao(frase: string) {
  const n = norma(frase);
  return palavras(n).some((w) => T1.has(w)) || /(?:^\W*|[,;:] )tambem\W/.test(n) || T2RE.test(n) || PARES.some((r) => r.test(n + " "));
}

/* ── voz passiva: ser/ficar + particípio ── */
const SER = new Set(`ser é és sou são somos era eras eram éramos foi fui foste foram fomos fora será serás serei serão seremos seria seriam seríamos seja sejas sejam sejamos fosse fosses fossem fôssemos for fores forem formos sido sendo`.split(" "));
const IRREG = lista(`aberto aberta abertos abertas aceito aceita aceitos aceitas dito dita ditos ditas eleito eleita eleitos eleitas entregue entregues escrito escrita escritos escritas descrito descrita descritos descritas
inscrito inscrita inscritos inscritas prescrito prescrita prescritos prescritas expulso expulsa expulsos expulsas extinto extinta extintos extintas feito feita feitos feitas desfeito desfeita refeito refeita satisfeito satisfeita ganho ganha ganhos
ganhas gasto gasta gastos gastas imposto imposta impostos impostas disposto disposta dispostos dispostas composto composta compostos compostas exposto exposta expostos expostas proposto proposta propostos propostas posto posta postos postas
impresso impressa impressos impressas pago paga pagos pagas preso presa presos presas suspenso suspensa suspensos suspensas visto vista vistos vistas previsto prevista previstos previstas revisto revista coberto coberta cobertos cobertas
descoberto descoberta descobertos descobertas morto morta mortos mortas solto solta soltos soltas salvo salva salvos salvas isento isenta isentos isentas limpo limpa limpos limpas aceso acesa acesos acesas submerso submersa vindo posto
incluso inclusa inclusos inclusas expresso expressa expressos expressas corrupto contido contida contidos contidas obtido obtida mantido mantida trazido trazida`);
const NAOPART = lista(`lado lados estado estados mercado mercados advogado advogada advogados advogadas cuidado cuidados resultado resultados significado passado passada pedido pedidos partido partidos sentido sentidos marido conteúdo comunidade cada nada toda tudo unidade
medida medidas vida vidas saída saídas entrada entradas jornada fachada fachadas escada escadas calçada calçadas moradia empregado empregados associado associados delegado deputado feriado feriados certificado mestrado condado segredo dado dados
obrigado ocupado adequado adequada adequados adequadas privado privada privados privadas elevado elevada inadimplido determinado determinada determinados determinadas rápido rápida rápidos rápidas válido válida válidos válidas inválido sólido sólida líquido
líquida úmido cálido ácido óxido vivido querido sábado agrado grado soldado teclado telhado ida idas dívida dúvida dívidas dúvidas bebida comida corrida ferida guarida torcida avenida largada parada paradas mancada temporada década
camada camadas estrada estradas geada pegada jogada risada metade verdade delicado complicado complicada complicados complicadas cansado preocupado interessado interessada interessados interessadas atrasado conhecido parecido divertido`);
const PARA = new Set(["que", "e", "ou", "mas", "porque", "quando", "se", "como", "pois", "onde", "enquanto"]);
export function passiva(frase: string) {
  for (const parte of frase.split(/[,;:()–—]/)) {
    const ac = palavras(parte.toLowerCase()), w = ac.map(norma); // "é" e "e" são palavras diferentes
    for (let i = 0; i < w.length; i++) {
      if (!SER.has(ac[i])) continue;
      for (let j = i + 1; j < w.length && j <= i + 5; j++) {
        // "são os equipamentos usados": com artigo no meio não é passiva
        if (PARA.has(ac[j]) || /^(?:o|a|os|as|um|uma|do|da|dos|das|no|na)$/.test(w[j])) break;
        if (SER.has(ac[j])) continue;
        if (IRREG.has(w[j]) || (/(?:ad|id|uíd)[oa]s?$/.test(w[j]) && w[j].length > 4 && !NAOPART.has(w[j]))) {
          return true;
        }
      }
    }
  }
  return false;
}

/* ── sílabas e Flesch para português ── */
export function silabas(p: string) {
  const w = p.toLowerCase().replace(/[^\p{L}]/gu, "");
  if (!w) return 1;
  let n = 0;
  for (let i = 0; i < w.length; i++) {
    const c = w[i], a = w[i - 1] || "";
    if (!/[aeiouáéíóúâêôãõàü]/.test(c)) continue;
    if (/[qg]/.test(w[i - 1] || "") && /[uü]/.test(c) && /[aeiouáéíóúâêôãõ]/.test(w[i + 1] || "")) continue; // que, gua
    if (!/[aeiouáéíóúâêôãõàü]/.test(a)) n++;
    else if (/[íú]/.test(c)) n++; // hiato: saída
    else if (/[aeoáéóâêôàãõ]/.test(c) && /[aeoáéóâêôàãõ]/.test(a) && !/ã|õ/.test(a)) n++; // a-e, o-a
    else if (/[aeoáéóâêôàãõ]/.test(c) && /[iuíú]/.test(a) && /[^qg]/.test(w[i - 2] || "")) n++; // i-a, u-o
  }
  return Math.max(1, n);
}
export function flesch(fr: string[]) {
  const w = fr.flatMap(palavras);
  if (!w.length || !fr.length) return 0;
  const s = w.reduce((t, x) => t + silabas(x), 0);
  return Math.max(0, Math.min(100, Math.round((248.835 - 1.015 * (w.length / fr.length) - 84.6 * (s / w.length)) * 10) / 10));
}

export const slugDe = (t: string, max = 75) => {
  const s = norma(t).replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return s.length <= max ? s : s.slice(0, max).replace(/-[^-]*$/, "");
};
