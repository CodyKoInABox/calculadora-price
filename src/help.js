// Conteúdo do menu de ajuda. Cada item descreve um campo, modo ou resultado da tela.
export const HELP_SECTIONS = [
  {
    id: 'comecar',
    title: 'Como começar',
    items: [
      {
        term: 'Passo a passo',
        text: 'Preencha o valor do bem, a entrada, os juros e o prazo. O resultado aparece ao lado e se atualiza sozinho depois de uma pausa.'
      },
      {
        term: 'Link da simulação',
        text: '"Copiar link" gera um endereço com toda a configuração. Quem abrir o link vê a mesma simulação.'
      }
    ]
  },
  {
    id: 'campos',
    title: 'Os campos',
    items: [
      {
        term: 'Calcular parcela ou A partir da parcela',
        text: '"Calcular parcela" mostra a parcela do financiamento que você descreveu. "A partir da parcela" faz o caminho inverso: você informa a parcela máxima que cabe no orçamento e a calculadora mostra quanto dá para financiar ou qual é a entrada mínima.'
      },
      {
        term: 'Valor total do bem',
        text: 'Preço do imóvel ou do bem. O valor financiado é o valor total menos a entrada.'
      },
      {
        term: 'Entrada',
        text: 'Valor pago à vista. Quanto maior a entrada, menor o valor financiado.'
      },
      {
        term: 'Juros',
        text: 'Taxa do financiamento, em mês ou em ano. A taxa anual é convertida para a mensal equivalente (juros compostos), e não dividida por 12. O campo mostra a equivalente abaixo.'
      },
      {
        term: 'Prazo',
        text: 'Número de meses do financiamento, de 1 a 600.'
      },
      {
        term: '1º vencimento',
        text: 'Mês da primeira parcela. Serve só para as datas da tabela de amortização.'
      },
      {
        term: 'Parcela regular máxima',
        text: 'Usado em "A partir da parcela". Pagamentos extras não entram nesse limite.'
      },
      {
        term: 'Calcular pela renda',
        text: 'Informe a renda bruta mensal e escolha 25%, 30% ou 35%. O valor resultante vira a parcela máxima.'
      }
    ]
  },
  {
    id: 'modelos',
    title: 'Modelos de parcela',
    items: [
      {
        term: 'Price',
        text: 'Parcelas iguais do início ao fim. No começo, a maior parte da parcela é juros; ao longo do tempo, a amortização cresce.'
      },
      {
        term: 'SAC',
        text: 'Decrescentes: a amortização é igual todo mês (valor financiado ÷ prazo) e os juros caem junto com o saldo. A primeira parcela é a maior e o total de juros é menor que na Price. Escolha em "Formato das parcelas".'
      },
      {
        term: 'Curva',
        text: 'Você desenha se as parcelas sobem ou descem no prazo. Os presets (Crescente, Sobe e desce, Rápido → suave, Suave → rápido) são pontos de partida. O financiamento sempre quita o saldo no prazo.'
      },
      {
        term: 'Price ou SAC? (Price × SAC)',
        text: 'Compara as duas tabelas com o mesmo valor, taxa e prazo. Na SAC, a amortização é igual todo mês, então a primeira parcela é maior e os juros totais costumam ser menores.'
      },
      {
        term: 'Comparar propostas (A vs B)',
        text: 'Compara duas propostas, ou cenários independentes, cada um com entrada, prazo, juros e extras próprios. "Copiar A → B" duplica o cenário A.'
      },
      {
        term: 'Correção monetária (TR/IPCA)',
        text: 'Em Opções avançadas, para Price, SAC e Price ou SAC?. Você informa um índice anual constante (uma projeção de TR ou IPCA), convertido para mensal: (1 + anual)^(1/12) − 1. Todo mês o saldo é corrigido por esse índice antes dos juros. Na Price a parcela sobe junto com o índice (parcela do mês k = PMT × (1 + índice)^k); no SAC a amortização é (valor financiado ÷ prazo) × (1 + índice)^k. O total pago inclui a correção. É diferente do SACRE, que reajusta a parcela só a cada 12 meses.'
      },
      {
        term: 'SACRE',
        text: 'Opção dentro da Price (cálculo direto). A parcela é recalculada a cada 12 meses sobre o saldo devedor. Com uma taxa de correção (TR) preenchida, o saldo é corrigido todo mês antes dos juros.'
      }
    ]
  },
  {
    id: 'resultados',
    title: 'O que significa cada resultado',
    items: [
      {
        term: 'Valor financiado',
        text: 'Valor total do bem menos a entrada. É a base de cálculo dos juros.'
      },
      {
        term: 'Primeira e última parcela regular',
        text: 'Valor da primeira e da última parcela, sem contar os pagamentos extras.'
      },
      {
        term: 'Total pago',
        text: 'Entrada, mais todas as parcelas regulares, mais os pagamentos extras.'
      },
      {
        term: 'Juros totais',
        text: 'Soma dos juros de todos os meses do financiamento.'
      },
      {
        term: 'CET (custo efetivo total)',
        text: 'Taxa anual que iguala o valor recebido aos pagamentos, somando seguros e taxas informados. Sem custos, ela é a própria taxa contratada.'
      },
      {
        term: 'Seguros e taxas',
        text: 'Soma das tarifas iniciais, da taxa de administração, do MIP e do DFI calculados mês a mês.'
      },
      {
        term: 'Correção monetária acumulada',
        text: 'Total das correções aplicadas ao saldo (TR no SACRE ou o índice de Correção monetária). Aparece só quando há correção.'
      },
      {
        term: 'Saldo devedor',
        text: 'Quanto ainda falta pagar depois do pagamento de cada mês.'
      },
      {
        term: 'Desembolso total',
        text: 'Parcela regular mais pagamento extra no mês. É o valor que sai do seu bolso naquele mês.'
      },
      {
        term: 'Piso de juros',
        text: 'Aparece quando a parcela de um mês da curva é menor que os juros do mês. Para não gerar amortização negativa, a parcela é elevada até o valor dos juros.'
      },
      {
        term: 'Comprometimento da renda',
        text: 'Preencha "Renda mensal bruta" em Opções avançadas para ver quanto da renda a parcela compromete (parcela + seguros e taxa mensal, sem os extras). No SAC a primeira parcela é a maior; na Curva ou com correção monetária, a maior pode vir depois, e é ela que conta. Acima de 30% aparece um alerta, porque os bancos costumam limitar a parcela a 30% da renda bruta.'
      },
    ]
  },
  {
    id: 'extras',
    title: 'Pagamentos extras',
    items: [
      {
        term: 'Recorrência',
        text: 'Único (um mês), todo mês, todo ano ou a cada N meses. Em recorrências, o "início" é o primeiro mês do pagamento.'
      },
      {
        term: 'Reduzir parcela',
        text: 'Os extras amortizam o saldo e a parcela cai, de modo que o financiamento seja quitado no prazo contratado.'
      },
      {
        term: 'Reduzir prazo',
        text: 'Os extras amortizam o saldo, a parcela contratada continua igual e o financiamento termina antes.'
      },
      {
        term: 'Amortizar ou investir?',
        text: 'Aparece recolhido abaixo do resumo quando há pagamentos extras. Compara o patrimônio no fim do contrato, com a dívida quitada nos dois casos: investindo os extras (cada um rende até o fim) ou amortizando e investindo a diferença de parcela que deixa de pagar todo mês. O rendimento é anual efetivo e constante; marque "Isento de IR" para LCI/LCA, senão vale o IR regressivo sobre o ganho. A taxa de empate mostra a partir de que rendimento investir compensa. Seguros e taxas não entram nesta conta.'
      },
    ]
  },
  {
    id: 'custos',
    title: 'Seguros e taxas',
    intro: 'Esses valores entram no CET. A parcela só muda se você financiar tarifas e IOF.',
    items: [
      {
        term: 'Tarifas iniciais',
        text: 'Avaliação, registro e cartório. Pagas uma vez.'
      },
      {
        term: 'Taxa de administração',
        text: 'Valor fixo pago todo mês.'
      },
      {
        term: 'MIP',
        text: 'Seguro por morte e invalidez, em % ao mês sobre o saldo devedor. Diminui conforme o saldo cai.'
      },
      {
        term: 'DFI',
        text: 'Seguro de danos ao imóvel, em % ao ano sobre o valor do bem.'
      },
      {
        term: 'IOF e tarifas financiadas',
        text: 'Em Seguros e taxas. IOF de pessoa física: 0,0082% ao dia sobre cada amortização, contando os dias até o vencimento (mês de 30 dias) e no máximo 365 dias, mais 0,38% fixo sobre o valor liberado. As alíquotas são editáveis. Financiamento habitacional do SFH é isento, por isso vem desligado. Sem financiar, IOF e tarifas são pagos no ato e entram no CET. Com "Financiar tarifas e IOF", eles somam ao valor financiado (o IOF incide sobre o próprio total, então o valor é achado por aproximações sucessivas), a parcela sobe e o CET considera que você recebeu só o valor pedido. No cálculo inverso e no A vs B, o IOF é sempre pago no ato.'
      },
    ]
  },
  {
    id: 'cenarios',
    title: 'Cenários, comparação e exportação',
    items: [
      {
        term: 'Cenários salvos',
        text: 'Guardam a configuração no próprio navegador, com um nome. Marque de 2 a 4 para comparar lado a lado.'
      },
      {
        term: 'Importar e exportar JSON',
        text: 'Leva os cenários salvos para outro computador ou navegador.'
      },
      {
        term: 'Exportar CSV e PDF',
        text: 'Gera a tabela de amortização. O PDF inclui o resumo e a tabela no cálculo direto, e os indicadores lado a lado nas comparações.'
      }
    ]
  },
  {
    id: 'ferramentas',
    title: 'Outras ferramentas',
    items: [
      {
        term: 'Descobrir a taxa',
        text: 'Para ofertas "N vezes de R$ X": informe o preço à vista, o número e o valor das parcelas. A taxa mensal é a que iguala o preço à vista (menos a entrada) às parcelas descontadas mês a mês (TIR); a anual é (1 + mensal)^12 − 1. Com "primeira parcela no ato", ela é paga na compra. Tarifas pagas no ato entram só no CET. O botão "Ver tabela e gráficos" abre o simulador com essa taxa.'
      },
      {
        term: 'Antecipar parcelas e Simular atraso a partir do simulador',
        text: 'Abaixo do resumo, "Usar este financiamento em" abre Antecipação ou Cobrança com o valor, a entrada, o prazo, a taxa e o sistema da simulação. A 1ª parcela fica no dia 10 do mês inicial, e você pode mudar. Parcelas intermediárias, seguros, taxas e correção monetária não vão junto (com SACRE ou correção ligada os botões não aparecem). As duas páginas guardam o que você preenche na URL, então o link pode ser compartilhado.'
      },
      {
        term: 'Portabilidade ou refinanciamento',
        text: 'Em "Mais ferramentas". Informe o saldo devedor de hoje, o prazo restante e os juros do contrato atual, e a taxa e o prazo da proposta. Mostra a nova parcela, o total que ainda falta pagar nos dois casos (com os custos à vista somados à proposta), em quantos meses a diferença das parcelas paga esses custos e o CET da proposta. Custos podem ser pagos à vista ou somados ao novo saldo. Em "Mais opções": correção do saldo (a mesma nos dois contratos) e o rendimento do seu dinheiro, para ver a economia em valor de hoje. Prazo maior baixa a parcela mas pode custar mais no total.'
      },
      {
        term: 'Alugar ou comprar?',
        text: 'Em "Mais ferramentas". Compara, depois do número de anos escolhido, o patrimônio de quem compra financiado (imóvel valorizado − saldo devedor + o que investiu) com o de quem aluga e investe a entrada, os custos de compra e, todo mês, a diferença entre parcela e aluguel (investe quem gasta menos no mês). Aluguel reajustado uma vez por ano; valorização e rendimento (já sem IR) são taxas anuais constantes. Custo de venda, seguros do financiamento, IPTU e condomínio não entram, a não ser em "Custos de quem compra". O resultado depende muito das premissas, então teste outras.'
      }
    ]
  },
  {
    id: 'limites',
    title: 'Limites da simulação',
    items: [
      {
        term: 'Simulação estimativa',
        text: 'Correção monetária, IOF, seguros e taxas só entram se você informar, e a correção usa um índice constante. Não inclui outros impostos nem custos que não foram preenchidos. Não substitui a análise de um profissional nem a proposta de uma instituição financeira.'
      }
    ]
  }
]
