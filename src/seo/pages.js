/**
 * Páginas públicas do site (uma URL real por intenção de busca). Cada uma vira um
 * HTML estático no build (scripts/seoPages.mjs) com título, descrição, canonical e
 * o cabeçalho já escrito, e abre a tela (view) indicada já configurada (preset).
 *
 * Este arquivo não importa nada: é lido também pelo Node na hora do build.
 */
export const SITE_ORIGIN = 'https://codykoinabox.github.io'
export const BASE_PATH = '/calculadora-price/'
export const SITE_URL = SITE_ORIGIN + BASE_PATH
export const SITE_NAME = 'Calculadora Price Avançada'

/**
 * slug: caminho depois de BASE_PATH ('' = início). view: tela do app (navigation.js).
 * preset: query aplicada quando a URL chega sem query (mesmas chaves do link compartilhável).
 * crumb: nome curto na trilha de navegação.
 */
export const SEO_PAGES = [
  {
    slug: '',
    view: 'calculadora',
    preset: '',
    crumb: 'Início',
    title: 'Calculadora Price Avançada: financiamento com curva de parcelas',
    description: 'Simulador de financiamento grátis: Tabela Price e SAC, curva de parcelas editável, parcelas intermediárias (balões), comparação de propostas e exportação em PDF.',
    h1: 'Calculadora Price Avançada',
    lead: 'Simule financiamentos com curva de parcelas editável, balões e comparações Price × SAC que as calculadoras comuns não têm. Grátis, direto no navegador, sem cadastro.'
  },
  {
    slug: 'calculadora-curva-de-parcelas',
    view: 'calculadora',
    preset: 'm=growing',
    crumb: 'Curva de parcelas',
    title: 'Calculadora de curva de parcelas: parcelas variáveis e personalizadas',
    description: 'Desenhe a curva das parcelas do financiamento (crescentes, decrescentes ou do seu jeito) e veja na hora o valor de cada parcela, os juros e o total pago. Grátis.',
    h1: 'Calculadora de curva de parcelas',
    lead: 'Financiamento com parcelas personalizadas: arraste os pontos da curva para deixar as parcelas crescentes, decrescentes ou com o formato que couber no seu orçamento. A calculadora acha o valor de cada parcela que quita a dívida na mesma taxa.'
  },
  {
    slug: 'parcelas-intermediarias',
    view: 'calculadora',
    preset: 'be=1&ex=every:12:12:20000',
    crumb: 'Parcelas intermediárias',
    title: 'Calculadora de parcelas intermediárias (balões) no financiamento',
    description: 'Simule financiamento com parcelas intermediárias, anuais ou em meses escolhidos, e veja quanto a parcela mensal ou o prazo diminuem. Tabela Price e SAC, grátis.',
    h1: 'Financiamento com parcelas intermediárias (balões)',
    lead: 'Inclua pagamentos extras em meses escolhidos, uma vez ou a cada N meses, e veja o efeito na parcela mensal, no prazo e nos juros pagos.'
  },
  {
    slug: 'tabela-price',
    view: 'calculadora',
    preset: '',
    crumb: 'Tabela Price',
    title: 'Tabela Price: calculadora online com fórmula e tabela de amortização',
    description: 'Calcule a parcela fixa da Tabela Price, veja a fórmula, os juros e a amortização mês a mês, e exporte a tabela em CSV ou PDF. Calculadora grátis e sem cadastro.',
    h1: 'Calculadora Tabela Price',
    lead: 'Parcelas fixas pelo sistema francês de amortização: informe valor, entrada, prazo e taxa para ver a parcela, o total de juros e a tabela completa mês a mês.'
  },
  {
    slug: 'tabela-sac',
    view: 'calculadora',
    preset: 'm=sac',
    crumb: 'Tabela SAC',
    title: 'Tabela SAC: calculadora de amortização constante com fórmula',
    description: 'Simule financiamento pelo SAC: amortização constante, parcelas decrescentes, primeira e última parcela, juros totais e tabela mês a mês. Grátis e sem cadastro.',
    h1: 'Calculadora Tabela SAC',
    lead: 'No Sistema de Amortização Constante a dívida cai sempre o mesmo valor e as parcelas diminuem mês a mês. Veja a primeira e a última parcela, os juros e a tabela completa.'
  },
  {
    slug: 'price-ou-sac',
    view: 'calculadora',
    preset: 'm=compare',
    crumb: 'Price ou SAC',
    title: 'Price ou SAC: qual compensa mais? Compare na calculadora',
    description: 'Compare Tabela Price e SAC lado a lado com os mesmos dados: parcela inicial, total pago, juros e saldo devedor ao longo do tempo. Descubra qual sistema compensa.',
    h1: 'Price ou SAC: qual compensa mais?',
    lead: 'Veja lado a lado o mesmo financiamento nos dois sistemas: quanto cada um cobra de parcela no início, de juros no total e como o saldo devedor cai.'
  },
  {
    slug: 'comparar-financiamentos',
    view: 'calculadora',
    preset: 'm=ab',
    crumb: 'Comparar propostas',
    title: 'Comparar financiamentos: simulador de propostas A × B',
    description: 'Compare duas propostas de financiamento com entrada, prazo, taxa, sistema (Price ou SAC) e custos diferentes, e veja qual sai mais barata no total e no CET.',
    h1: 'Comparar duas propostas de financiamento',
    lead: 'Coloque lado a lado duas ofertas de bancos ou lojas, cada uma com sua entrada, prazo, taxa, sistema e custos, e veja a diferença de parcela e de total pago.'
  },
  {
    slug: 'quanto-posso-financiar',
    view: 'calculadora',
    preset: 'dir=inverse',
    crumb: 'Quanto posso financiar',
    title: 'Quanto posso financiar? Calculadora pela parcela que cabe no bolso',
    description: 'Informe a parcela máxima que cabe no orçamento, o prazo e a taxa e descubra o valor do imóvel ou do bem que você consegue financiar, em Price ou SAC.',
    h1: 'Quanto posso financiar?',
    lead: 'Comece pela parcela que cabe no seu orçamento: a calculadora inverte a conta e mostra o valor financiável e o preço máximo do bem com a sua entrada.'
  },
  {
    slug: 'amortizar-ou-investir',
    view: 'calculadora',
    preset: 'be=1&ex=every:12:12:10000&ee=term',
    crumb: 'Amortizar ou investir',
    title: 'Amortizar ou investir? Calculadora de amortização extra',
    description: 'Vale mais amortizar o financiamento ou investir o dinheiro? Simule pagamentos extras reduzindo prazo ou parcela e compare com aplicar o mesmo valor.',
    h1: 'Amortizar o financiamento ou investir?',
    lead: 'Simule amortizações extras (reduzindo o prazo ou a parcela) e compare com investir o mesmo dinheiro a uma taxa de rendimento que você escolhe.'
  },
  {
    slug: 'descobrir-taxa-de-juros',
    view: 'taxa',
    preset: '',
    crumb: 'Descobrir a taxa de juros',
    title: 'Descobrir a taxa de juros de um parcelamento ou financiamento',
    description: 'A oferta diz "12x de R$ 99"? Descubra a taxa de juros embutida ao mês e ao ano, o CET e quanto você paga a mais em relação ao preço à vista.',
    h1: 'Descobrir a taxa de juros',
    lead: 'A loja ou o banco ofereceu "N vezes de R$ X"? Informe o preço à vista e as parcelas para ver a taxa embutida ao mês e ao ano, o CET e quanto você paga a mais.'
  },
  {
    slug: 'antecipacao-de-parcelas',
    view: 'antecipacao',
    preset: '',
    crumb: 'Antecipação de parcelas',
    title: 'Antecipação de parcelas: calcule o desconto dos juros',
    description: 'Calcule quanto economiza antecipando parcelas do financiamento ou amortizando o saldo devedor em uma data: desconto dos juros, novo saldo e nova tabela.',
    h1: 'Antecipação de parcelas',
    lead: 'Antecipe parcelas ou amortize o saldo devedor em uma data. Veja os juros economizados, o novo saldo e a nova tabela.'
  },
  {
    slug: 'parcelas-em-atraso',
    view: 'cobranca',
    preset: '',
    crumb: 'Parcelas em atraso',
    title: 'Parcelas em atraso: calculadora de multa, juros e vencimento antecipado',
    description: 'Calcule o valor das parcelas atrasadas com multa, juros de mora e correção, e o total exigível do saldo no vencimento antecipado do financiamento.',
    h1: 'Parcelas em atraso e vencimento antecipado',
    lead: 'Calcule o total exigível do saldo após parcelas vencidas e não pagas, com o abatimento dos juros futuros e os encargos.'
  },
  {
    slug: 'portabilidade-de-financiamento',
    view: 'portabilidade',
    preset: '',
    crumb: 'Portabilidade',
    title: 'Portabilidade de financiamento: vale a pena trocar de banco?',
    description: 'Simule a portabilidade ou o refinanciamento do saldo devedor: nova parcela, total que falta pagar e em quantos meses os custos da troca se pagam.',
    h1: 'Portabilidade ou refinanciamento',
    lead: 'Recebeu uma proposta para levar o saldo devedor a outro banco ou renegociar a taxa? Compare a parcela, o total que ainda falta pagar e em quantos meses os custos da troca se pagam.'
  },
  {
    slug: 'alugar-ou-comprar',
    view: 'alugar',
    preset: '',
    crumb: 'Alugar ou comprar',
    title: 'Alugar ou comprar imóvel financiado? Calculadora de patrimônio',
    description: 'Compare o patrimônio de quem compra o imóvel financiado com o de quem aluga e investe a diferença, com valorização, reajuste do aluguel e rendimento.',
    h1: 'Alugar ou comprar?',
    lead: 'Compare o patrimônio de quem compra financiado com o de quem aluga e investe a diferença, com as mesmas premissas e o mesmo dinheiro nos dois casos.'
  }
]

export const HOME_PAGE = SEO_PAGES[0]

/** Página usada pelo 404.html (endereço desconhecido): não indexável, abre o simulador. */
export const NOT_FOUND_PAGE = {
  slug: null,
  view: 'calculadora',
  preset: '',
  crumb: 'Página não encontrada',
  title: 'Página não encontrada | Calculadora Price Avançada',
  description: 'Este endereço não existe. Use o simulador de financiamento ou escolha uma das ferramentas.',
  h1: 'Página não encontrada',
  lead: 'Este endereço não existe. Use o simulador abaixo ou escolha uma das ferramentas no menu.',
  noindex: true
}

/** Caminho público de uma página ('/calculadora-price/tabela-sac/'). */
export const pagePath = page => BASE_PATH + (page.slug ? page.slug + '/' : '')
/** URL absoluta (canonical) de uma página. */
export const pageUrl = page => SITE_ORIGIN + pagePath(page)

/** Página que corresponde a um pathname; null se o caminho não é de nenhuma página. */
export function pageFromPath(pathname) {
  if (typeof pathname !== 'string') return null
  let rest = pathname
  if (rest.startsWith(BASE_PATH)) rest = rest.slice(BASE_PATH.length)
  else if (rest + '/' === BASE_PATH) rest = ''
  else return null
  rest = rest.replace(/index\.html$/, '').replace(/\/+$/, '')
  return SEO_PAGES.find(page => page.slug === rest) ?? null
}

/** Página principal (canonical) de uma tela do app. */
export const pageForView = view => SEO_PAGES.find(page => page.view === view && (view !== 'calculadora' || page.slug === '')) ?? HOME_PAGE
