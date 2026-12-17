# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [Não lançado]

### SEO
- Cada calculadora tem endereço próprio com HTML estático gerado no build (#88): `/calculadora-curva-de-parcelas/`, `/parcelas-intermediarias/`, `/tabela-price/`, `/tabela-sac/`, `/price-ou-sac/`, `/comparar-financiamentos/`, `/quanto-posso-financiar/`, `/amortizar-ou-investir/`, `/descobrir-taxa-de-juros/`, `/antecipacao-de-parcelas/`, `/parcelas-em-atraso/`, `/portabilidade-de-financiamento/` e `/alugar-ou-comprar/`. Título, descrição, canonical, hreflang e h1 próprios; as páginas do simulador abrem já configuradas (ex.: curva). Abas e "Mais ferramentas" viram links reais; `/#taxa` e os outros hashes antigos redirecionam mantendo a query; `404.html` (noindex) abre o simulador.
- Texto em cada página (#89): o que é, como usar, fórmulas, exemplo com números do motor (conferidos com as fórmulas fechadas nos testes), perguntas frequentes, trilha de navegação e links para todas as calculadoras. Visível sem JavaScript.
- JSON-LD (WebApplication gratuita, WebSite, WebPage, BreadcrumbList, FAQPage e HowTo na curva), Open Graph e Twitter card com imagem 1200×630 por página (#90).
- `sitemap.xml` e `robots.txt` no build; manifest com atalhos, categorias e ícones PNG; apple-touch-icon (#91).
- Fontes sem bloquear a primeira pintura e HTML estático que não atrasa o LCP (#92).

### Corrigido
- Price: a última parcela não absorve mais o erro de arredondamento acumulado. Cada parcela fica a até cerca de 1 centavo da PMT exata, com o centavo escolhido mês a mês para o saldo seguir o saldo exato da Price. Exemplo: 100 mil a 2% a.m. em 480 meses terminava com última parcela de 1.367,83 (regular 2.000,15); agora termina em 2.000,15. As parcelas podem variar 1 centavo entre si. SACRE sem TR acompanha a Price; SAC, Curva e SACRE com TR não mudam.

### Adicionado
- Página "Alugar ou comprar?" (em Mais ferramentas): patrimônio de quem compra financiado × quem aluga e investe a diferença, com as premissas na tela, tabela ano a ano e estado na URL.
- Página "Portabilidade ou refinanciamento" (em Mais ferramentas): nova parcela, total que falta pagar, retorno dos custos da troca e CET da proposta, com estado na URL.
- Botões "Antecipar parcelas" e "Simular atraso" abaixo do resumo, abrindo essas páginas com o financiamento da simulação; Antecipação e Cobrança agora guardam o estado na URL.
- "Amortizar ou investir?" de volta, recolhido abaixo do resumo quando há pagamentos extras. Agora compara o patrimônio final com os mesmos fluxos de caixa (o que deixa de ir para as parcelas ao amortizar também rende), com IR regressivo opcional e taxa de empate. Motor em #78.
- IOF e tarifas financiadas: em Seguros e taxas, switch de IOF (0,0082% ao dia até 365 dias + 0,38%, editáveis; desligado por padrão porque o SFH é isento) e "Financiar tarifas e IOF", que soma tarifas e IOF ao valor financiado. Tudo entra no CET. Link com `iof=1`, `iofd=`, `ioff=`, `fin=1`. Motor em #64.
- Comprometimento da renda: "Renda mensal bruta (opcional)" em Opções avançadas mostra no resumo quanto da renda a parcela (ou a maior parcela, no SAC/Curva/correção) compromete, com alerta acima de 30% e a renda mínima. Link com `renda=`. Motor em #63.
- Correção monetária (TR/IPCA) na Price, no SAC e em Price ou SAC?: em Opções avançadas, um índice anual constante (convertido para mensal) corrige o saldo todo mês antes dos juros. Link com `ix=4.5`. Motor em #65.
- SAC sozinho: "Formato das parcelas" agora tem Price, SAC e Curva livre em "Simular" (antes o SAC só aparecia em Price × SAC). Link com `m=sac`; cenários salvos mantêm o SAC.
- Página "Descobrir a taxa" (`#taxa`, aba no topo): a partir do preço à vista e de "N vezes de R$ X", mostra a taxa embutida ao mês e ao ano, o CET com tarifas, o total pago e o acréscimo sobre o preço à vista, com opção de primeira parcela no ato e entrada. Estado na URL (`?preco=&parcelas=&parcela=&ato=1&entrada=&tarifas=`) e botão para abrir o simulador com a taxa encontrada.
- Menu de ajuda, aberto pelo botão "Ajuda" no topo. Explica cada campo, os modelos de parcela, o que significa cada resultado (incluindo CET e piso de juros), pagamentos extras, seguros e taxas, cenários e limites da simulação. Conteúdo em `src/help.js`.
- Conferência das contas (`src/engine/proof.js`): amortizado + saldo devedor = financiado (+ correção TR); total pago + saldo devedor = financiado + juros (+ correção TR); e, no fim do prazo, juros = total pago − financiado. Usada só pelos testes automatizados, sem seção visível na tela.
- Tela de antecipação de parcelas (`#antecipacao`): marcar parcelas como pagas, em aberto ou a antecipar, ou amortizar um valor ou o saldo quitado na data. Escolha entre reduzir prazo ou reduzir parcela, com Price, SAC ou Curva, e pró-rata dos juros por dias corridos ou por parcelas. Mostra memória de cálculo e nova tabela.
- Tela de cobrança e vencimento antecipado (`#cobranca`): checagem dos requisitos (mínimo de parcelas vencidas e prazo de notificação, configuráveis na tela), abatimento dos juros futuros pelo saldo presente da tabela, multa e juros de mora, com memória de cálculo. Multa acima de 2% mostra aviso (CDC, art. 52, §1º) sem bloquear o cálculo.
- Motor puro em `src/engine/` (`contract`, `prepayment`, `collection`, `dates`), com testes de valores calculados à mão.

### Alterado
- Interface refeita (#52, #55–#59 e o PR final), sem mudança nos cálculos:
  - Barra superior fixa com as abas Financiamento, Antecipação e Cobrança e os botões de ajuda, feedback e GitHub. Tema claro e escuro automático, seguindo o sistema, com cores em tokens CSS (`src/styles/tokens.css`).
  - Formulário com os campos principais primeiro: "O que você quer descobrir?", valor do bem, entrada (com % e valor financiado), prazo (com anos) e juros (mês/ano). SACRE, pagamentos extras e seguros/taxas ficam em "Opções avançadas", que abre sozinho quando há algo ativo.
  - Tipo de análise em abas (Simular, Price × SAC, A vs B), separado do formato das parcelas (Fixas ou Curva livre).
  - Resumo com a resposta principal em destaque (parcela, ou valor máximo do bem/entrada mínima no cálculo inverso) e cartões de total pago, juros e CET.
  - Gráficos e tabela seguem o tema. A tabela tem a primeira coluna fixa e legendas com cor.
  - Comparações Price × SAC e A vs B com veredito e tabela lado a lado, que marca o melhor valor e mostra a diferença.
  - Antecipação e Cobrança em etapas numeradas, com os mesmos campos do simulador e um estado vazio que diz o que fazer.
  - No celular (e em telas estreitas), uma barra inferior mostra a parcela e o botão "Ver resultado" enquanto o resumo está fora da tela.
  - Acessibilidade: grupos de botões com rótulo e `aria-pressed`, switches com nome e botões de ícone com `aria-label`.
- Modo Curva com "maior parcela" mais rápido (`solveFromMaxPayment`, #28): a escala da curva é buscada a partir do cálculo anterior e o scan deixou de refazer a busca completa a cada candidato. Resultados idênticos aos da versão anterior, verificados em `src/engine/solver.equivalence.test.js`.
- Ferramentas de build atualizadas: Vite 8, Vitest 5 e `@vitejs/plugin-react` 6 (#19). Sem mudança de uso nem de cálculo.
- Painel "Amortizar ou investir?" removido da tela principal. O módulo `src/engine/invest.js` continua na API do motor.
- Textos de apoio abaixo de "Direção do cálculo" e "Modelo de parcelas" explicam cada opção.
- Botões secundários com o mesmo estilo em toda a calculadora. Cards de resultado não quebram mais valores em duas linhas. Checkboxes deixaram de herdar a altura dos campos de texto.

## [2.0.0]

### Alterado (interno, sem mudança de uso)
- O motor (`math`, `costs`, `invest`, `sacre`) foi movido para `src/engine/`, sem dependência de React ou DOM. `src/engine/index.js` é a API pública.
- Helpers de estado, defaults e a conversão de taxas saíram do `App.jsx` para `src/appState.js`. `InterestField` e `ExtrasEditor` viraram componentes próprios. `saveBlob` foi para `src/download.js`. O `App.jsx` caiu de cerca de 1270 para 973 linhas.

### Adicionado
- Testes de propriedades do motor com `fast-check`: saldo sempre zera, amortizações fecham o principal, SAC e Price com parcela constante, identidade do razão no SACRE, balão nunca alonga o prazo.
- `npm run build:engine` gera `dist-engine/`, um pacote ESM sem dependências com o motor. Ainda não publicado no npm.

### Pendente
- Reducer para o estado do `App.jsx` e hook para os cenários salvos (#31 segue aberta).
- Publicação do pacote `calculadora-price-engine` (#32 segue aberta).

## [1.6.0]

### Adicionado
- Comparação de até 4 cenários salvos lado a lado: tabela de indicadores (parcelas, juros, total pago, CET, seguros) e gráfico do saldo devedor mês a mês.
- Relatório PDF próprio, gerado no navegador sem dependências. Inclui o resumo e a tabela completa no modo de cálculo direto, e os indicadores lado a lado nos modos Price × SAC e A vs B. Não usa mais `window.print()`.
- PWA: manifesto, ícone e service worker. Depois do primeiro carregamento, a calculadora abre offline. Fontes do Google ficam fora do cache e caem para a fonte do sistema.

### Notas
- O PDF usa Helvetica com codificação WinAnsi. Caracteres fora dessa codificação (por exemplo, setas) aparecem como `?`.
- O bundle cresceu para cerca de 499 kB (155 kB gzip). Ainda não investiguei a causa.

## [1.5.0]

### Adicionado
- Cenários salvos no navegador (localStorage): salvar a configuração atual com um nome, carregar e excluir. Cada cenário guarda o mesmo conteúdo de um link de compartilhamento, incluindo custos, SACRE e modo A vs B.
- Exportar e importar cenários em JSON. A importação valida o formato e ignora entradas inválidas.

### Alterado
- Carregar um link ou um cenário passa a usar os valores padrão para o que não foi informado, em vez de manter o estado atual. Os cenários A e B do modo A vs B são mantidos ao carregar um cenário de outro modo.

## [1.4.0]

### Adicionado
- Sistema SACRE como variação da Price no cálculo direto: a parcela é recalculada a cada 12 meses sobre o saldo devedor, e a parcela fica constante dentro de cada ano.
- Campo de correção do saldo (TR) em % a.m., aplicado todo mês antes dos juros. Sem TR, o SACRE é igual à Price.
- Coluna "Correção TR" na tabela de amortização e métrica de correção acumulada, aparecendo só quando há TR.
- Parâmetros `sc` e `tr` nos links de compartilhamento.

### Notas
- A última parcela absorve o resíduo da TR do último ano, por isso fica acima das demais.
- SACRE não está disponível no limite de renda nem em Price × SAC.

## [1.3.0]

### Adicionado
- Painel "Amortizar ou investir?": compara os juros economizados pelos extras com o rendimento líquido de aplicar o mesmo dinheiro até o fim do contrato. Mostra a taxa de equilíbrio e aceita aplicações isentas de IR.
- CET em cada cenário do modo A vs B.
## [1.2.0]

### Adicionado
- CET (custo efetivo total) no resumo e na comparação Price × SAC, calculado pela TIR mensal dos fluxos e anualizado.
- Bloco "Seguros e taxas" com tarifas iniciais, taxa de administração, MIP (sobre o saldo) e DFI (sobre o imóvel). Afetam só o CET, não a parcela.
- Total de seguros e taxas no resumo, com a diferença em pontos percentuais em relação à taxa contratada.
- "Calcular pela renda": define a parcela máxima como 25%, 30% ou 35% da renda bruta (modo "A partir da parcela").
- Seguros e taxas entram no link de compartilhamento.

### Observações
- No modo A vs B, o CET ainda não é exibido.

## [1.1.0]

### Corrigido
- Cálculo inverso com curva ("A partir da parcela") não trava mais a tela: roda em Web Worker e cancela cálculos obsoletos.
- Arrastar a curva no modo inverso não dispara mais o solver a cada frame.
- `npm run test:status` agora falha quando a suíte quebra, bloqueando o deploy.

### Alterado
- Resultados recalculam automaticamente após editar os campos (com pequeno atraso).
- Erros de validação aparecem no formulário, em vez de `alert()`.
- Editor da curva tem sliders com valor visível para cada ponto.
- Gráfico ampliado mantém o foco dentro do diálogo e o devolve ao fechar.
- Bundle menor: só os componentes do Chart.js em uso são registrados.

### Interno
- ESLint com regras de React Hooks, executado no CI.
- Valores padrão centralizados em `src/defaults.js`.
