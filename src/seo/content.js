/**
 * Texto das páginas públicas (seo/pages.js): seções, exemplo numérico e perguntas
 * frequentes. Vai para o HTML estático no build e para o JSON-LD. Os números vêm
 * de buildExamples() (o motor da calculadora) pelos marcadores {{chave}}.
 */
import { buildExamples } from './examples'

const brlFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl = value => brlFormat.format(value).replace(/\u00a0/g, ' ')
export const pct = (value, digits = 2) => (value * 100).toFixed(digits).replace('.', ',') + '%'
const sum = (rows, key) => Math.round(rows.reduce((total, row) => total + row[key], 0) * 100) / 100

/** Valores formatados usados nos textos ({{chave}}). */
export function exampleVars(ex = buildExamples()) {
  const { base, price, sac, curve, balloons, amortize, wealth, inverse, rate, refinance, prepayment, collection, rentVsBuy } = ex
  const anticipated = prepayment.anticipated
  return {
    pv: brl(base.property), dp: brl(base.down), fin: brl(price.principal), n: String(base.months),
    i: pct(base.rate, 0).replace(',00', ''), ia: pct(Math.expm1(12 * Math.log1p(base.rate))),
    priceFirst: brl(price.first), priceFirstInterest: brl(price.firstInterest), priceFirstAmort: brl(price.firstAmortization),
    priceInterest: brl(price.totalInterest), pricePaid: brl(price.totalPaid),
    sacAmort: brl(sac.firstAmortization), sacFirst: brl(sac.first), sacLast: brl(sac.last), sacInterest: brl(sac.totalInterest), sacPaid: brl(sac.totalPaid),
    sacSecond: brl(sac.paymentAt(2)), sacDrop: brl(Math.round((sac.first - sac.paymentAt(2)) * 100) / 100),
    diffInterest: brl(Math.round((price.totalInterest - sac.totalInterest) * 100) / 100),
    diffFirst: brl(Math.round((sac.first - price.first) * 100) / 100),
    curveFirst: brl(curve.first), curveLast: brl(curve.last), curveInterest: brl(curve.totalInterest),
    curveExtra: brl(Math.round((curve.totalInterest - price.totalInterest) * 100) / 100),
    balloonAmount: brl(ex.balloonRows[0].amount), b1: brl(balloons.paymentAt(13)), b2: brl(balloons.paymentAt(25)),
    balloonTotal: brl(balloons.totalBalloon), balloonInterest: brl(balloons.totalInterest),
    balloonSaved: brl(Math.round((price.totalInterest - balloons.totalInterest) * 100) / 100),
    amortAmount: brl(ex.extraRows[0].amount), amortMonths: String(amortize.effectiveMonths), amortLast: brl(amortize.last),
    amortInterest: brl(amortize.totalInterest), amortSaved: brl(wealth.interestSaved), monthsSaved: String(base.months - amortize.effectiveMonths),
    amortContrib: brl(wealth.contributed), amortizeWealth: brl(wealth.amortizeWealth), investWealth: brl(wealth.investWealth),
    investRate: pct(wealth.annualRate, 0).replace(',00', ''), breakEven: pct(wealth.breakEvenAnnual),
    maxPayment: brl(ex.maxPayment), invPrincipal: brl(inverse.principal), invProperty: brl(inverse.property),
    rateCash: brl(ex.rateOffer.cashPrice), ratePayment: brl(ex.rateOffer.payment), rateN: String(ex.rateOffer.installments),
    rateMonthly: pct(rate.monthlyRate), rateAnnual: pct(rate.annualRate), rateInterest: brl(rate.totalInterest), rateMarkup: pct(rate.markup),
    refBalance: brl(ex.refinanceInput.balance), refOld: pct(ex.refinanceInput.currentRate), refNew: pct(ex.refinanceInput.newRate),
    refMonths: String(ex.refinanceInput.newMonths), refCosts: brl(ex.refinanceInput.upfrontCosts),
    refOldFirst: brl(refinance.currentFirst), refNewFirst: brl(refinance.newFirst), refSavings: brl(refinance.savings),
    refBreakEven: String(refinance.breakEvenMonth), refCet: pct(refinance.cetAnnual),
    preCount: String(anticipated.length), preNominal: brl(sum(anticipated, 'nominal')), prePresent: brl(sum(anticipated, 'presentValue')),
    preDiscount: brl(sum(anticipated, 'discount')), preLastNominal: brl(anticipated[anticipated.length - 1].nominal),
    preLastPresent: brl(anticipated[anticipated.length - 1].presentValue),
    colUnpaid: String(collection.unpaid.length), colFine: brl(collection.charges.fine), colMora: brl(collection.charges.mora),
    colBalance: brl(collection.balance), colAbated: brl(collection.abated), colDemand: brl(collection.demand),
    rentValue: brl(ex.rentInput.rent), rentCosts: brl(ex.rentInput.purchaseCosts), rentAdjust: pct(ex.rentInput.rentAdjustAnnual, 0).replace(',00', ''),
    rentApprec: pct(ex.rentInput.appreciationAnnual, 0).replace(',00', ''), rentReturn: pct(ex.rentInput.investReturnAnnual, 0).replace(',00', ''),
    rentHorizon: String(ex.rentInput.horizonMonths), buyerWealth: brl(rentVsBuy.buyerWealth), renterWealth: brl(rentVsBuy.renterWealth),
    rentDiff: brl(Math.abs(rentVsBuy.difference)), rentWinner: rentVsBuy.winner === 'rent' ? 'quem aluga e investe' : 'quem compra'
  }
}

/** Troca {{chave}} pelos valores; chave desconhecida é erro (pega texto desatualizado no teste). */
export function fill(text, vars) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in vars)) throw new Error('Valor de exemplo desconhecido: ' + key)
    return vars[key]
  })
}

const BASE_EXAMPLE = '<p>Nos exemplos desta página: bem de <strong>{{pv}}</strong>, entrada de <strong>{{dp}}</strong> (valor financiado de <strong>{{fin}}</strong>), <strong>{{n}} meses</strong> e juros de <strong>{{i}} ao mês</strong> ({{ia}} ao ano). São os mesmos valores com que a calculadora abre, então dá para conferir cada número acima.</p>'

const PRICE_FORMULA = '<p class="seo-formula">PMT = PV × i ÷ [1 − (1 + i)<sup>−n</sup>]</p><p>PV é o valor financiado, i é a taxa mensal (1% = 0,01) e n é o número de parcelas. Em cada mês, juros = saldo × i e amortização = PMT − juros.</p>'
const SAC_FORMULA = '<p class="seo-formula">A = PV ÷ n &nbsp;·&nbsp; parcela<sub>k</sub> = A + i × saldo<sub>k−1</sub></p><p>A amortização A é sempre a mesma; os juros caem porque o saldo cai A por mês, e a parcela diminui junto.</p>'

/** Conteúdo de cada página, por slug. html das seções é confiável (escrito aqui); faq é texto puro. */
export const CONTENT = {
  '': {
    sections: [
      { h2: 'O que esta calculadora faz', html: '<p>A Calculadora Price Avançada simula financiamentos de imóveis, carros e qualquer compra a prazo direto no navegador. Além da parcela fixa da <a href="/calculadora-price/tabela-price/">Tabela Price</a> e das parcelas decrescentes do <a href="/calculadora-price/tabela-sac/">SAC</a>, ela tem o que as calculadoras comuns não têm: uma <a href="/calculadora-price/calculadora-curva-de-parcelas/">curva de parcelas editável</a>, em que você desenha como as parcelas evoluem, e <a href="/calculadora-price/parcelas-intermediarias/">parcelas intermediárias (balões)</a> nos meses que escolher.</p><ul><li>Parcela, total pago, total de juros e tabela de amortização mês a mês.</li><li><a href="/calculadora-price/price-ou-sac/">Price × SAC</a> lado a lado e <a href="/calculadora-price/comparar-financiamentos/">duas propostas A × B</a> com custos diferentes.</li><li>Seguros (MIP e DFI), tarifa mensal, IOF, correção pela TR ou IPCA e CET.</li><li><a href="/calculadora-price/quanto-posso-financiar/">Quanto posso financiar</a> a partir da parcela que cabe no orçamento.</li><li>Exportação em CSV e PDF e link para compartilhar a simulação.</li></ul>' },
      { h2: 'Como usar', html: '<ol><li>Informe o valor do bem, a entrada, o prazo em meses e a taxa de juros (ao mês ou ao ano).</li><li>Escolha o sistema: Price, SAC ou Curva.</li><li>Se quiser, inclua pagamentos extras, seguros e taxas.</li><li>Veja a parcela, os gráficos e a tabela; exporte ou copie o link.</li></ol>' },
      { h2: 'Exemplo com os valores iniciais', html: BASE_EXAMPLE + '<ul><li><strong>Price:</strong> 36 parcelas de {{priceFirst}}, total de juros de {{priceInterest}}.</li><li><strong>SAC:</strong> primeira parcela de {{sacFirst}}, última de {{sacLast}}, juros de {{sacInterest}}.</li><li><strong>Curva crescente:</strong> começa em {{curveFirst}} e termina em {{curveLast}}, juros de {{curveInterest}}.</li></ul>' }
    ],
    faq: [
      { q: 'A Calculadora Price Avançada é gratuita?', a: 'Sim. É gratuita, não pede cadastro e funciona direto no navegador. O código é aberto (licença MIT) e está no GitHub.' },
      { q: 'Meus dados são enviados para algum servidor?', a: 'Não. Todos os cálculos rodam no seu navegador. O site não tem backend; os valores só aparecem na URL quando você copia o link para compartilhar.' },
      { q: 'Qual a diferença entre Tabela Price e SAC?', a: 'Na Price as parcelas são iguais e a amortização cresce com o tempo. No SAC a amortização é igual todo mês e as parcelas começam maiores e diminuem. Com a mesma taxa e o mesmo prazo, o SAC paga menos juros no total.' },
      { q: 'O resultado é igual ao do banco?', a: 'A conta de juros e amortização é a mesma, mas o banco pode incluir seguros, tarifas, correção e arredondamentos próprios. Inclua esses custos nas opções avançadas para chegar mais perto; a simulação é uma estimativa e não substitui a proposta oficial.' }
    ],
    related: ['calculadora-curva-de-parcelas', 'parcelas-intermediarias', 'price-ou-sac', 'descobrir-taxa-de-juros']
  },

  'calculadora-curva-de-parcelas': {
    sections: [
      { h2: 'O que é uma curva de parcelas', html: '<p>Na Tabela Price todas as parcelas são iguais; no SAC elas caem um pouco por mês. A <strong>curva de parcelas</strong> deixa você escolher o formato: parcelas que começam baixas e crescem junto com a renda, que sobem e depois descem, ou qualquer outro desenho. A taxa de juros continua a mesma; muda só como o pagamento se distribui no tempo.</p><p>É útil para comparar propostas de construtoras e financiamentos diretos com parcelas escalonadas, planejar um financiamento que acompanhe um aumento de renda esperado ou entender quanto custa adiar o pagamento.</p>' },
      { h2: 'Como usar a calculadora de curva de parcelas', html: '<ol><li>Informe o valor do bem, a entrada, o prazo e a taxa de juros.</li><li>Em “Sistema de amortização”, escolha <strong>Curva</strong>.</li><li>Comece por um formato pronto (Crescente, Sobe e desce, Rápido → suave ou Suave → rápido) ou ajuste os seis pontos da curva.</li><li>Veja o valor de cada parcela, o total de juros e o gráfico. Se quiser, inclua parcelas intermediárias.</li><li>Exporte a tabela em CSV ou PDF ou copie o link com a curva.</li></ol>' },
      { h2: 'Como a calculadora acha o valor de cada parcela', html: '<p>Os seis pontos da curva definem um peso relativo para cada mês (entre os pontos, a curva é suavizada). A parcela do mês k é o peso daquele mês vezes um mesmo fator:</p><p class="seo-formula">parcela<sub>k</sub> = fator × peso<sub>k</sub> &nbsp;·&nbsp; Σ parcela<sub>k</sub> ÷ (1 + i)<sup>k</sup> = PV</p><p>A calculadora procura o fator que faz o valor presente das parcelas, à taxa do contrato, ser igual ao valor financiado, ou seja, o fator que quita a dívida exatamente no último mês. Como na Price e no SAC, os juros de cada mês são saldo × i. Se uma parcela ficar abaixo dos juros do mês, ela sobe para pelo menos os juros, para o saldo não crescer.</p>' },
      { h2: 'Exemplo: parcelas crescentes', html: BASE_EXAMPLE + '<p>Com o formato <strong>Crescente</strong>, a primeira parcela é de <strong>{{curveFirst}}</strong> e a última de <strong>{{curveLast}}</strong>. O total de juros fica em <strong>{{curveInterest}}</strong>, contra {{priceInterest}} na Price com parcelas fixas de {{priceFirst}}: <strong>{{curveExtra}} a mais</strong>, porque no começo você amortiza pouco e o saldo demora mais para cair.</p>' },
      { h2: 'Quando parcelas crescentes ou decrescentes fazem sentido', html: '<ul><li><strong>Crescentes:</strong> quando a renda deve subir (fim da faculdade, promoção, aluguel que vai acabar). Custam mais juros.</li><li><strong>Decrescentes:</strong> quando há folga agora e você quer pagar menos juros, como no SAC, só que com o formato que preferir.</li><li><strong>Sobe e desce:</strong> para concentrar o esforço num período e aliviar depois.</li></ul><p>Combine a curva com <a href="/calculadora-price/parcelas-intermediarias/">parcelas intermediárias</a> (13º salário, bônus) e compare com <a href="/calculadora-price/price-ou-sac/">Price e SAC</a> para ver o custo de cada escolha.</p>' }
    ],
    faq: [
      { q: 'Parcelas crescentes pagam mais juros?', a: 'Sim. Com parcelas menores no começo você amortiza menos nos primeiros meses, o saldo devedor fica alto por mais tempo e os juros se acumulam. No exemplo desta página, a curva crescente paga {{curveExtra}} a mais de juros que a Tabela Price com a mesma taxa e o mesmo prazo.' },
      { q: 'Dá para fazer parcelas decrescentes?', a: 'Dá. Ajuste os pontos da curva para começar alto e terminar baixo. Quanto mais cedo você paga, menos juros, como acontece no SAC.' },
      { q: 'A taxa de juros muda com a curva?', a: 'Não. A taxa é a mesma em todos os meses; a curva só muda o valor de cada parcela. A calculadora ajusta o tamanho das parcelas para quitar o valor financiado exatamente no prazo.' },
      { q: 'O banco aceita parcelas no formato que eu quiser?', a: 'Depende da instituição. Financiamentos bancários costumam usar Price ou SAC, enquanto construtoras e financiamentos diretos às vezes aceitam parcelas escalonadas. Use a simulação para negociar e confira a proposta oficial.' },
      { q: 'Posso salvar ou compartilhar a curva?', a: 'Sim. O link da página guarda os pontos da curva e os demais valores; é só copiar e compartilhar. Também dá para exportar a tabela em CSV ou PDF.' }
    ],
    howTo: { name: 'Como simular um financiamento com curva de parcelas', steps: ['Informe o valor do bem, a entrada, o prazo e a taxa de juros.', 'Em Sistema de amortização, escolha Curva.', 'Escolha um formato pronto ou ajuste os seis pontos da curva.', 'Confira o valor de cada parcela, os juros e o gráfico, e inclua parcelas intermediárias se quiser.', 'Exporte a tabela em CSV ou PDF ou copie o link da simulação.'] },
    related: ['parcelas-intermediarias', 'tabela-price', 'tabela-sac', 'price-ou-sac']
  },

  'parcelas-intermediarias': {
    sections: [
      { h2: 'O que são parcelas intermediárias', html: '<p>Parcelas intermediárias, também chamadas de balões ou reforços, são pagamentos extras além da parcela mensal: por exemplo, todo dezembro com o 13º salário, ou uma vez, quando sair o FGTS ou a venda de outro bem. São comuns em imóveis na planta e em financiamentos diretos com a construtora.</p>' },
      { h2: 'Como simular', html: '<ol><li>Preencha valor, entrada, prazo e taxa.</li><li>Ligue <strong>Pagamentos extras</strong> e informe o mês, o valor e se o pagamento se repete (todo mês, todo ano ou a cada N meses).</li><li>Escolha o efeito: <strong>reduzir a parcela</strong> (a parcela é recalculada depois de cada balão) ou <strong>reduzir o prazo</strong> (a parcela continua igual e o contrato acaba antes).</li></ol><p>Funciona com Price, SAC e com a <a href="/calculadora-price/calculadora-curva-de-parcelas/">curva de parcelas</a>.</p>' },
      { h2: 'Exemplo: {{balloonAmount}} a cada 12 meses', html: BASE_EXAMPLE + '<p>Na Price, com um pagamento extra de <strong>{{balloonAmount}}</strong> nos meses 12, 24 e 36 e efeito “reduzir a parcela”: a parcela começa em {{priceFirst}}, cai para <strong>{{b1}}</strong> a partir do mês 13 e para <strong>{{b2}}</strong> a partir do mês 25. O último balão só precisa cobrir o que resta do saldo, então os extras somam {{balloonTotal}}. O total de juros cai de {{priceInterest}} para <strong>{{balloonInterest}}</strong> ({{balloonSaved}} a menos).</p>' },
      { h2: 'Reduzir a parcela ou o prazo?', html: '<p>Reduzir o prazo costuma economizar mais juros, porque o saldo acaba antes. Reduzir a parcela dá mais folga no orçamento. Teste os dois na calculadora; para saber se vale mais amortizar ou aplicar o dinheiro, veja <a href="/calculadora-price/amortizar-ou-investir/">amortizar ou investir</a>.</p>' }
    ],
    faq: [
      { q: 'Parcela intermediária diminui os juros?', a: 'Sim. O balão abate o saldo devedor e os juros dos meses seguintes são calculados sobre um saldo menor. No exemplo desta página, três pagamentos anuais reduzem os juros em {{balloonSaved}}.' },
      { q: 'Posso usar o 13º salário como parcela intermediária?', a: 'Pode. Cadastre um pagamento que se repete todo ano no mês em que você recebe o 13º e veja o efeito na parcela ou no prazo.' },
      { q: 'O que acontece se o balão for maior que o saldo?', a: 'O pagamento é limitado ao saldo devedor do mês e o financiamento termina ali.' }
    ],
    related: ['calculadora-curva-de-parcelas', 'amortizar-ou-investir', 'antecipacao-de-parcelas', 'tabela-price']
  },

  'tabela-price': {
    sections: [
      { h2: 'O que é a Tabela Price', html: '<p>A Tabela Price, ou sistema francês de amortização, é o jeito mais comum de calcular financiamentos e parcelamentos no Brasil. Todas as parcelas têm o mesmo valor. No começo, a maior parte da parcela é juros; com o tempo, os juros caem e a amortização (o pedaço que abate a dívida) cresce.</p>' },
      { h2: 'Fórmula da parcela', html: PRICE_FORMULA },
      { h2: 'Exemplo calculado', html: BASE_EXAMPLE + '<p>Parcela = 240.000 × 0,01 ÷ [1 − 1,01<sup>−36</sup>] = <strong>{{priceFirst}}</strong>. No primeiro mês, os juros são {{fin}} × 1% = {{priceFirstInterest}} e a amortização é {{priceFirst}} − {{priceFirstInterest}} = {{priceFirstAmort}}. Ao fim das 36 parcelas você paga {{pricePaid}}, dos quais <strong>{{priceInterest}}</strong> são juros. A última parcela pode diferir alguns centavos por arredondamento.</p>' },
      { h2: 'Tabela de amortização completa', html: '<p>A calculadora mostra a tabela mês a mês (parcela, juros, amortização e saldo devedor), os gráficos de composição da parcela e de saldo, e exporta tudo em CSV ou PDF. Dá para incluir seguros, tarifas, IOF, correção monetária pela TR ou IPCA e o SACRE nas opções avançadas.</p>' }
    ],
    faq: [
      { q: 'Como calcular a parcela da Tabela Price?', a: 'Use PMT = PV × i ÷ [1 − (1 + i)^−n], com PV o valor financiado, i a taxa mensal em decimal e n o número de parcelas. Para {{fin}} em {{n}} meses a {{i}} ao mês, a parcela é {{priceFirst}}.' },
      { q: 'Por que na Price eu pago mais juros que no SAC?', a: 'Porque a Price amortiza menos no começo: o saldo devedor cai mais devagar e os juros, calculados sobre o saldo, somam mais. No exemplo desta página, a Price paga {{diffInterest}} a mais de juros que o SAC.' },
      { q: 'A Tabela Price é juros compostos?', a: 'Os juros de cada mês incidem sobre o saldo devedor, e a parcela é calculada pela fórmula de valor presente com juros compostos. Como cada parcela paga todos os juros do mês, não há juros sobre juros no saldo.' },
      { q: 'Como converter taxa anual em mensal?', a: 'Use i mensal = (1 + i anual)^(1/12) − 1. Por exemplo, {{i}} ao mês equivale a {{ia}} ao ano. A calculadora aceita a taxa ao mês ou ao ano e faz a conversão.' }
    ],
    related: ['tabela-sac', 'price-ou-sac', 'calculadora-curva-de-parcelas', 'descobrir-taxa-de-juros']
  },

  'tabela-sac': {
    sections: [
      { h2: 'O que é o SAC', html: '<p>No Sistema de Amortização Constante, a dívida diminui sempre o mesmo valor por mês. Como os juros são calculados sobre um saldo cada vez menor, a parcela começa mais alta e cai um pouco todo mês. É o sistema mais usado no financiamento imobiliário dos grandes bancos.</p>' },
      { h2: 'Fórmulas do SAC', html: SAC_FORMULA },
      { h2: 'Exemplo calculado', html: BASE_EXAMPLE + '<p>A amortização mensal é {{fin}} ÷ 36 = <strong>{{sacAmort}}</strong>. A primeira parcela é {{sacAmort}} + 1% × {{fin}} = <strong>{{sacFirst}}</strong>; a segunda, {{sacSecond}} (cai {{sacDrop}} por mês); a última, <strong>{{sacLast}}</strong>. O total de juros é <strong>{{sacInterest}}</strong>, ou seja, i × PV × (n + 1) ÷ 2.</p>' },
      { h2: 'SAC ou Price?', html: '<p>O SAC paga menos juros, mas exige uma parcela inicial maior: no exemplo, {{diffFirst}} acima da Price no primeiro mês. Veja os dois lado a lado em <a href="/calculadora-price/price-ou-sac/">Price ou SAC</a>.</p>' }
    ],
    faq: [
      { q: 'Como calcular a parcela no SAC?', a: 'Divida o valor financiado pelo número de parcelas para achar a amortização. A parcela de cada mês é essa amortização mais os juros sobre o saldo do mês anterior. Para {{fin}} em {{n}} meses a {{i}} ao mês, a primeira parcela é {{sacFirst}} e a última {{sacLast}}.' },
      { q: 'Quanto se paga de juros no SAC?', a: 'Sem correção monetária, o total de juros é i × PV × (n + 1) ÷ 2. No exemplo desta página, {{sacInterest}}.' },
      { q: 'No SAC as parcelas sempre diminuem?', a: 'Sem correção, sim. Com TR ou IPCA, o saldo é corrigido e a parcela pode subir em alguns meses; a calculadora mostra esse efeito nas opções avançadas.' }
    ],
    related: ['tabela-price', 'price-ou-sac', 'calculadora-curva-de-parcelas', 'quanto-posso-financiar']
  },

  'price-ou-sac': {
    sections: [
      { h2: 'Price × SAC com os mesmos dados', html: BASE_EXAMPLE + '<ul><li><strong>Price:</strong> parcelas fixas de {{priceFirst}}; total de juros {{priceInterest}}.</li><li><strong>SAC:</strong> começa em {{sacFirst}} e termina em {{sacLast}}; total de juros {{sacInterest}}.</li></ul><p>O SAC economiza <strong>{{diffInterest}}</strong> de juros, mas a primeira parcela é <strong>{{diffFirst}}</strong> maior.</p>' },
      { h2: 'Qual compensa mais?', html: '<ul><li><strong>SAC</strong> compensa se a parcela inicial cabe com folga no orçamento: paga menos juros e o saldo cai mais rápido.</li><li><strong>Price</strong> compensa se você precisa da menor parcela possível no começo ou prefere parcelas iguais do início ao fim.</li><li>Para um meio-termo, use a <a href="/calculadora-price/calculadora-curva-de-parcelas/">curva de parcelas</a> e desenhe o formato que preferir.</li></ul>' },
      { h2: 'Fórmulas', html: '<h3>Price</h3>' + PRICE_FORMULA + '<h3>SAC</h3>' + SAC_FORMULA }
    ],
    faq: [
      { q: 'O que é melhor, Price ou SAC?', a: 'Com a mesma taxa e o mesmo prazo, o SAC paga menos juros. A Price tem parcela inicial menor. No exemplo desta página, o SAC economiza {{diffInterest}} de juros e começa {{diffFirst}} mais caro.' },
      { q: 'Posso trocar de Price para SAC depois?', a: 'Depende do contrato e do banco. Uma alternativa é amortizar com pagamentos extras, que reduz os juros em qualquer sistema.' },
      { q: 'O saldo devedor cai mais rápido em qual sistema?', a: 'No SAC, porque a amortização é constante desde o primeiro mês. Na Price a amortização começa pequena e cresce com o tempo.' }
    ],
    related: ['tabela-price', 'tabela-sac', 'comparar-financiamentos', 'calculadora-curva-de-parcelas']
  },

  'comparar-financiamentos': {
    sections: [
      { h2: 'Compare duas propostas de verdade', html: '<p>Propostas diferentes quase nunca têm só a taxa diferente: muda a entrada, o prazo, o sistema e os custos (seguros MIP e DFI, tarifa mensal, IOF, tarifas de contratação). O modo <strong>Comparar propostas</strong> coloca A e B lado a lado, cada uma com seu sistema e seus custos, e mostra a diferença de parcela, de total pago e de CET.</p>' },
      { h2: 'Como usar', html: '<ol><li>Preencha a proposta A (valor, entrada, prazo, taxa, Price ou SAC).</li><li>Preencha a proposta B.</li><li>Abra os custos de cada uma e inclua seguros, tarifas e IOF.</li><li>Compare parcela, total pago, juros e CET e veja o gráfico das duas.</li></ol>' },
      { h2: 'Exemplo', html: '<p>A calculadora já abre com uma comparação: A com entrada de {{dp}}, 36 meses a {{i}} ao mês ({{priceFirst}} por mês na Price) e B com entrada maior, prazo de 48 meses e taxa de 0,85% ao mês. Troque pelos números das suas propostas.</p>' }
    ],
    faq: [
      { q: 'Como saber qual financiamento é mais barato?', a: 'Compare o CET (custo efetivo total), que junta juros, seguros e tarifas numa taxa só, e o total pago trazido a valor presente. Só a taxa de juros não basta.' },
      { q: 'Posso comparar mais de duas opções?', a: 'Sim. Além do modo A × B, você pode salvar cenários e comparar vários de uma vez no painel de cenários.' }
    ],
    related: ['price-ou-sac', 'descobrir-taxa-de-juros', 'portabilidade-de-financiamento', 'tabela-price']
  },

  'quanto-posso-financiar': {
    sections: [
      { h2: 'Comece pela parcela', html: '<p>Em vez de partir do preço do bem, informe a <strong>parcela máxima</strong> que cabe no seu orçamento. A calculadora inverte a conta e mostra quanto dá para financiar e qual o preço máximo do bem com a sua entrada, em Price, SAC ou curva.</p>' },
      { h2: 'Fórmula (Price)', html: '<p class="seo-formula">PV = PMT × [1 − (1 + i)<sup>−n</sup>] ÷ i</p><p>No SAC, a parcela mais alta é a primeira, então o valor financiado é o que deixa a primeira parcela igual ao seu limite: PV = PMT ÷ (1/n + i).</p>' },
      { h2: 'Exemplo', html: '<p>Com parcela máxima de <strong>{{maxPayment}}</strong>, {{n}} meses a {{i}} ao mês na Price, dá para financiar <strong>{{invPrincipal}}</strong>. Com entrada de {{dp}}, o bem pode custar até <strong>{{invProperty}}</strong>.</p><p>Bancos costumam limitar a parcela a uma fração da renda (muitas vezes 30%). A calculadora tem um campo de renda que transforma esse limite na parcela máxima.</p>' }
    ],
    faq: [
      { q: 'Quanto posso financiar com a minha renda?', a: 'Multiplique a renda pela fração que o banco aceita comprometer (muitas vezes 30%) para achar a parcela máxima e use o modo inverso da calculadora. Com parcela de {{maxPayment}}, {{n}} meses e {{i}} ao mês, o valor financiável na Price é {{invPrincipal}}.' },
      { q: 'No SAC eu consigo financiar menos?', a: 'Com a mesma parcela máxima, sim: no SAC a primeira parcela é a maior, e é ela que precisa caber no orçamento.' }
    ],
    related: ['tabela-price', 'tabela-sac', 'calculadora-curva-de-parcelas', 'alugar-ou-comprar']
  },

  'amortizar-ou-investir': {
    sections: [
      { h2: 'A pergunta', html: '<p>Sobrou dinheiro: é melhor usar para amortizar o financiamento ou investir? Amortizar “rende” a taxa do financiamento, sem risco e sem imposto. Investir rende a taxa da aplicação, menos o imposto de renda. A calculadora compara os dois caminhos com os seus números.</p>' },
      { h2: 'Como simular', html: '<ol><li>Preencha o financiamento e ligue <strong>Pagamentos extras</strong> com os valores que pretende amortizar.</li><li>Escolha reduzir o prazo ou a parcela.</li><li>No resultado, informe o rendimento do investimento (e se é isento de IR, como LCI e LCA) para ver o patrimônio de cada caminho e a taxa a partir da qual investir compensa.</li></ol>' },
      { h2: 'Exemplo', html: BASE_EXAMPLE + '<p>Amortizando <strong>{{amortAmount}}</strong> nos meses 12 e 24 com efeito “reduzir prazo” (no mês 36 o contrato já acabou), o financiamento termina em <strong>{{amortMonths}} meses</strong> em vez de {{n}} (a última parcela é de {{amortLast}}) e os juros caem para {{amortInterest}}: <strong>{{amortSaved}} a menos</strong>.</p><p>Investindo os mesmos {{amortContrib}} a {{investRate}} ao ano com IR regressivo, o patrimônio no fim seria {{investWealth}}; amortizando (e investindo as parcelas que deixam de existir), {{amortizeWealth}}. Neste exemplo amortizar ganha; investir só compensaria acima de <strong>{{breakEven}} ao ano</strong> bruto.</p>' }
    ],
    faq: [
      { q: 'Vale mais a pena amortizar ou investir?', a: 'Amortizar ganha quando o rendimento líquido do investimento é menor que a taxa do financiamento. Com juros de {{i}} ao mês ({{ia}} ao ano), o exemplo desta página mostra que investir só compensaria acima de {{breakEven}} ao ano bruto.' },
      { q: 'É melhor reduzir o prazo ou a parcela?', a: 'Reduzir o prazo costuma economizar mais juros. Reduzir a parcela libera orçamento todo mês. A calculadora mostra os dois.' }
    ],
    related: ['parcelas-intermediarias', 'antecipacao-de-parcelas', 'tabela-price', 'calculadora-curva-de-parcelas']
  },

  'descobrir-taxa-de-juros': {
    sections: [
      { h2: 'Qual a taxa por trás do “N vezes de R$ X”?', html: '<p>Lojas e financeiras costumam anunciar só o número e o valor das parcelas. Com o preço à vista, a quantidade de parcelas e o valor de cada uma, a calculadora acha a taxa de juros embutida (ao mês e ao ano), o CET quando há tarifas e quanto você paga a mais que à vista.</p>' },
      { h2: 'Como a taxa é calculada', html: '<p>A taxa mensal i é a que faz o valor presente das parcelas igualar o valor financiado (preço à vista menos a entrada):</p><p class="seo-formula">preço − entrada = Σ<sub>t=1..N</sub> X ÷ (1 + i)<sup>t</sup></p><p>Não existe fórmula fechada para i; a calculadora resolve a equação numericamente (é a TIR do fluxo). Com a primeira parcela no ato (1 + N−1), ela é descontada do valor financiado. A taxa anual efetiva é (1 + i)<sup>12</sup> − 1.</p>' },
      { h2: 'Exemplo', html: '<p>Um produto de <strong>{{rateCash}}</strong> à vista oferecido em <strong>{{rateN}} × {{ratePayment}}</strong> sem entrada tem taxa de <strong>{{rateMonthly}} ao mês</strong> ({{rateAnnual}} ao ano). Você paga {{rateInterest}} a mais ({{rateMarkup}} acima do preço à vista).</p>' }
    ],
    faq: [
      { q: 'Como descobrir a taxa de juros de um parcelamento?', a: 'Informe o preço à vista, o número de parcelas e o valor de cada uma. A calculadora resolve a equação de valor presente e mostra a taxa ao mês e ao ano. Exemplo: {{rateCash}} em {{rateN}} × {{ratePayment}} tem juros de {{rateMonthly}} ao mês.' },
      { q: 'Parcelado “sem juros” pode ter juros?', a: 'Pode, quando o preço parcelado é maior que o preço à vista ou quando há desconto para pagar à vista. Use o preço à vista real para ver a taxa embutida.' },
      { q: 'Qual a diferença entre taxa de juros e CET?', a: 'O CET (custo efetivo total) inclui, além dos juros, tarifas, seguros e impostos. Ele é sempre igual ou maior que a taxa de juros.' }
    ],
    related: ['comparar-financiamentos', 'tabela-price', 'portabilidade-de-financiamento', 'antecipacao-de-parcelas']
  },

  'antecipacao-de-parcelas': {
    sections: [
      { h2: 'Desconto ao antecipar', html: '<p>Ao pagar parcelas antes do vencimento, você tem direito à redução proporcional dos juros (Código de Defesa do Consumidor, art. 52, § 2º). Na prática, cada parcela antecipada é paga pelo seu <strong>valor presente</strong>, descontada pela taxa do contrato. A calculadora mostra o desconto de cada parcela, os juros economizados, o novo saldo e a nova tabela.</p>' },
      { h2: 'Fórmula', html: '<p class="seo-formula">valor presente = parcela ÷ (1 + i)<sup>t</sup></p><p>t é o número de meses entre a data do pagamento e o vencimento da parcela. A antecipação também pode ser de um valor qualquer, que abate o saldo e reduz o prazo ou a parcela.</p>' },
      { h2: 'Exemplo', html: BASE_EXAMPLE + '<p>Logo depois de pagar a 12ª parcela da Price, antecipar as <strong>{{preCount}} últimas</strong> (da 31ª à 36ª), que somam {{preNominal}}, custa <strong>{{prePresent}}</strong>: desconto de <strong>{{preDiscount}}</strong>. A 36ª parcela, de {{preLastNominal}}, sai por {{preLastPresent}}.</p>' }
    ],
    faq: [
      { q: 'Antecipar parcelas dá desconto?', a: 'Sim. Pelo CDC, a antecipação reduz os juros proporcionalmente. Cada parcela é paga pelo valor presente à taxa do contrato; no exemplo desta página, antecipar as {{preCount}} últimas parcelas gera {{preDiscount}} de desconto.' },
      { q: 'É melhor antecipar as últimas ou as próximas parcelas?', a: 'As últimas têm mais desconto, porque estão mais longe e acumulam mais juros. Antecipar as próximas reduz o valor a pagar agora, mas o desconto é menor.' },
      { q: 'Antecipar é o mesmo que amortizar?', a: 'São parecidos: antecipar quita parcelas específicas pelo valor presente; amortizar abate um valor do saldo e reduz o prazo ou a parcela. A calculadora faz os dois.' }
    ],
    related: ['amortizar-ou-investir', 'parcelas-intermediarias', 'parcelas-em-atraso', 'tabela-price']
  },

  'parcelas-em-atraso': {
    sections: [
      { h2: 'O que entra na conta', html: '<p>Quando parcelas vencem e não são pagas, o contrato pode prever o <strong>vencimento antecipado</strong> da dívida: o banco passa a cobrar o saldo inteiro. O total exigível é o saldo das parcelas (vencidas e a vencer) menos os juros futuros, que precisam ser abatidos, mais os encargos de atraso: <strong>multa</strong> (limitada a 2% em contratos de consumo, art. 52, § 1º do CDC) e <strong>juros de mora</strong>, proporcionais aos dias de atraso.</p>' },
      { h2: 'Fórmulas', html: '<p class="seo-formula">multa = % × parcelas vencidas &nbsp;·&nbsp; mora = parcela × taxa mensal × dias ÷ 30</p><p class="seo-formula">total exigível = saldo nominal − juros futuros abatidos + multa + mora</p><p>Os juros futuros abatidos são a diferença entre o valor nominal das parcelas a vencer e o valor presente delas na data do cálculo, à taxa do contrato.</p>' },
      { h2: 'Exemplo', html: BASE_EXAMPLE + '<p>Com {{colUnpaid}} parcelas vencidas e não pagas (as de abril, maio e junho de 2026, calculado em 10/06/2026), multa de 2% e mora de 1% ao mês: multa de <strong>{{colFine}}</strong>, mora de <strong>{{colMora}}</strong>. O saldo nominal é {{colBalance}}; abatendo {{colAbated}} de juros futuros e somando os encargos, o total exigível fica em <strong>{{colDemand}}</strong>.</p>' }
    ],
    faq: [
      { q: 'Qual a multa máxima por atraso de parcela?', a: 'Em contratos de consumo, o CDC limita a multa a 2% do valor da prestação. A calculadora avisa se a multa informada passar disso.' },
      { q: 'Como calcular juros de mora?', a: 'Multiplique o valor da parcela pela taxa mensal de mora e pelos dias de atraso divididos por 30. Com 1% ao mês, uma parcela de {{priceFirst}} com 30 dias de atraso tem cerca de 1% de mora.' },
      { q: 'No vencimento antecipado eu pago os juros futuros?', a: 'Não. Os juros das parcelas que ainda não venceram precisam ser abatidos; a calculadora traz as parcelas futuras a valor presente pela taxa do contrato.' }
    ],
    related: ['antecipacao-de-parcelas', 'portabilidade-de-financiamento', 'tabela-price', 'tabela-sac']
  },

  'portabilidade-de-financiamento': {
    sections: [
      { h2: 'Vale a pena trocar?', html: '<p>Na portabilidade, outro banco quita o seu saldo devedor e você passa a pagar a ele, normalmente com taxa menor. No refinanciamento, você renegocia taxa ou prazo com o próprio banco. Em ambos, compare a nova parcela, o total que ainda falta pagar e os custos da troca (avaliação, registro, tarifas) e veja em quantos meses eles se pagam.</p>' },
      { h2: 'Cuidado com o prazo', html: '<p>Esticar o prazo baixa a parcela, mas pode aumentar o total pago. Por isso a calculadora mostra também o valor presente da economia e o CET do novo contrato.</p>' },
      { h2: 'Exemplo', html: '<p>Saldo de <strong>{{refBalance}}</strong> com {{refMonths}} meses restantes a {{refOld}} ao mês, proposta de {{refNew}} ao mês no mesmo prazo e {{refCosts}} de custos à vista: a parcela cai de {{refOldFirst}} para <strong>{{refNewFirst}}</strong>, a economia total é de <strong>{{refSavings}}</strong> e os custos se pagam no <strong>mês {{refBreakEven}}</strong>. O CET do novo contrato é {{refCet}} ao ano.</p>' }
    ],
    faq: [
      { q: 'Quando a portabilidade de financiamento compensa?', a: 'Quando a economia nas parcelas cobre os custos da troca em pouco tempo e o total pago cai. No exemplo desta página, reduzir a taxa de {{refOld}} para {{refNew}} ao mês economiza {{refSavings}} e os custos se pagam no mês {{refBreakEven}}.' },
      { q: 'Portabilidade e refinanciamento são a mesma coisa?', a: 'Não. Na portabilidade a dívida vai para outra instituição; no refinanciamento ela é renegociada, em geral com o mesmo banco. A conta para comparar é a mesma.' }
    ],
    related: ['comparar-financiamentos', 'descobrir-taxa-de-juros', 'antecipacao-de-parcelas', 'tabela-price']
  },

  'alugar-ou-comprar': {
    sections: [
      { h2: 'Comparação justa', html: '<p>A comparação parte do mesmo dinheiro para as duas pessoas. Quem compra gasta a entrada e os custos de compra (ITBI, escritura, registro) e paga as parcelas. Quem aluga investe esse valor e, todo mês, quem gasta menos investe a diferença. No fim do horizonte, compara-se o patrimônio: imóvel menos saldo devedor mais investimentos, contra os investimentos de quem aluga.</p>' },
      { h2: 'Premissas que você escolhe', html: '<ul><li>Valor do imóvel, entrada, custos de compra e o financiamento (Price ou SAC).</li><li>Aluguel inicial e reajuste anual.</li><li>Valorização anual do imóvel.</li><li>Rendimento anual do investimento, já líquido de IR.</li><li>Horizonte em meses e custos mensais de quem é dono.</li></ul>' },
      { h2: 'Exemplo', html: BASE_EXAMPLE + '<p>Com custos de compra de {{rentCosts}}, aluguel de {{rentValue}} reajustado {{rentAdjust}} ao ano, valorização de {{rentApprec}} ao ano, rendimento de {{rentReturn}} ao ano e horizonte de {{rentHorizon}} meses: patrimônio de quem compra <strong>{{buyerWealth}}</strong>, de quem aluga e investe <strong>{{renterWealth}}</strong>. Neste exemplo, {{rentWinner}} termina {{rentDiff}} à frente. Mudando as premissas, o resultado pode virar.</p>' }
    ],
    faq: [
      { q: 'É melhor alugar ou comprar um imóvel financiado?', a: 'Depende da taxa do financiamento, do aluguel, da valorização do imóvel e do rendimento do investimento. A calculadora compara o patrimônio das duas escolhas com as suas premissas; no exemplo desta página, {{rentWinner}} termina {{rentDiff}} à frente em {{rentHorizon}} meses.' },
      { q: 'A comparação inclui IPTU e condomínio?', a: 'Você pode incluir custos mensais de quem é dono. Custos de venda e manutenção não entram automaticamente.' }
    ],
    related: ['quanto-posso-financiar', 'amortizar-ou-investir', 'tabela-sac', 'calculadora-curva-de-parcelas']
  }
}

/** Conteúdo de uma página com os números do exemplo já preenchidos. */
export function pageContent(slug, vars = exampleVars()) {
  const raw = CONTENT[slug]
  if (!raw) return null
  return {
    sections: raw.sections.map(section => ({ h2: fill(section.h2, vars), html: fill(section.html, vars) })),
    faq: raw.faq.map(item => ({ q: fill(item.q, vars), a: fill(item.a, vars) })),
    howTo: raw.howTo ?? null,
    related: raw.related
  }
}
