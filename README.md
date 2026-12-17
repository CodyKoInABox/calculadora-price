# Calculadora Price Avançada

Simulador **gratuito** e **open source** (MIT) de financiamento pela Tabela Price e pelo SAC, com o que as calculadoras comuns não têm: **calculadora de curva de parcelas** (parcelas crescentes, decrescentes ou personalizadas), **parcelas intermediárias (balões)** em meses escolhidos e comparações Price × SAC e entre propostas.

**Usar online:** https://codykoinabox.github.io/calculadora-price/

| Calculadora | Link |
| --- | --- |
| Simulador de financiamento (Price, SAC, curva) | [início](https://codykoinabox.github.io/calculadora-price/) |
| Calculadora de curva de parcelas | [/calculadora-curva-de-parcelas/](https://codykoinabox.github.io/calculadora-price/calculadora-curva-de-parcelas/) |
| Parcelas intermediárias (balões) | [/parcelas-intermediarias/](https://codykoinabox.github.io/calculadora-price/parcelas-intermediarias/) |
| Tabela Price | [/tabela-price/](https://codykoinabox.github.io/calculadora-price/tabela-price/) |
| Tabela SAC | [/tabela-sac/](https://codykoinabox.github.io/calculadora-price/tabela-sac/) |
| Price ou SAC | [/price-ou-sac/](https://codykoinabox.github.io/calculadora-price/price-ou-sac/) |
| Comparar financiamentos (A × B) | [/comparar-financiamentos/](https://codykoinabox.github.io/calculadora-price/comparar-financiamentos/) |
| Quanto posso financiar | [/quanto-posso-financiar/](https://codykoinabox.github.io/calculadora-price/quanto-posso-financiar/) |
| Amortizar ou investir | [/amortizar-ou-investir/](https://codykoinabox.github.io/calculadora-price/amortizar-ou-investir/) |
| Descobrir a taxa de juros | [/descobrir-taxa-de-juros/](https://codykoinabox.github.io/calculadora-price/descobrir-taxa-de-juros/) |
| Antecipação de parcelas | [/antecipacao-de-parcelas/](https://codykoinabox.github.io/calculadora-price/antecipacao-de-parcelas/) |
| Parcelas em atraso | [/parcelas-em-atraso/](https://codykoinabox.github.io/calculadora-price/parcelas-em-atraso/) |
| Portabilidade de financiamento | [/portabilidade-de-financiamento/](https://codykoinabox.github.io/calculadora-price/portabilidade-de-financiamento/) |
| Alugar ou comprar | [/alugar-ou-comprar/](https://codykoinabox.github.io/calculadora-price/alugar-ou-comprar/) |

Criado por [CodyKoInABox](https://github.com/CodyKoInABox).

## Recursos

- Price tradicional e curva de parcelas editável
- Balões em meses específicos
- Comparação Price × SAC e cenários A vs B
- Gráficos, tabela de amortização, export CSV e PDF
- Share link com estado na URL (`?pv=&dp=&n=...`) — sem backend
- Uma página com endereço próprio por calculadora, com texto, fórmulas, exemplo calculado pelo motor e perguntas frequentes já no HTML
- 100% no navegador — sem cadastro

## Dev

```bash
npm install
npm run dev
```

## Testes

```bash
npm run test:run
```

Atualiza o badge compacto da UI (`src/test-status.json`):

```bash
npm run test:status
```

O CI roda os testes antes do build/deploy (`.github/workflows/deploy.yml`).

## Build

```bash
npm run build
npm run preview
```

## Páginas e SEO

As páginas públicas ficam em `src/seo/pages.js` (endereço, título, descrição, h1 e preset do simulador) e o texto em `src/seo/content.js`. Os números dos exemplos vêm do motor (`src/seo/examples.js`) e são conferidos com as fórmulas em `src/seo/content.test.js`. O `npm run build` gera, pelo plugin `scripts/seoPages.mjs`, um `index.html` por página (title, description, canonical, Open Graph, JSON-LD e o texto), o `404.html`, o `sitemap.xml` e o `robots.txt`. Endereços antigos com hash (`#taxa`, `#antecipacao`…) redirecionam para os novos.

Imagens de compartilhamento (`public/og/`): `PLAYWRIGHT_MODULE=… node scripts/og-images.mjs` depois de mudar título ou chamada de uma página.

## Licença

[MIT](LICENSE) — use, copie, modifique e redistribua livremente.

## Contribuir

Issues e PRs são bem-vindos em https://github.com/CodyKoInABox/calculadora-price.
