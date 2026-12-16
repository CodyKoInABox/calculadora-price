/**
 * Gera as imagens de compartilhamento (Open Graph, 1200×630) de cada página de
 * src/seo/pages.js em public/og/. Rode de novo quando mudar título ou chamada:
 *
 *   PLAYWRIGHT_MODULE=/caminho/para/playwright/index.mjs node scripts/og-images.mjs
 *
 * (Playwright não é dependência do projeto; o padrão é importar "playwright".)
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SEO_PAGES, SITE_NAME } from '../src/seo/pages.js'
import { ogImageFile } from '../src/seo/og.js'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

const esc = value => String(value).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

// Frase curta da imagem (a descrição da página é longa demais para 3 linhas).
const TAGLINES = {
  '': 'Price, SAC, curva de parcelas editável e balões. Grátis, no navegador.',
  'calculadora-curva-de-parcelas': 'Parcelas crescentes, decrescentes ou do seu jeito, na mesma taxa.',
  'parcelas-intermediarias': 'Balões e reforços nos meses que você escolher: parcela ou prazo menor.',
  'tabela-price': 'Parcela fixa, fórmula e tabela de amortização mês a mês.',
  'tabela-sac': 'Amortização constante, parcelas decrescentes e juros totais.',
  'price-ou-sac': 'Os dois sistemas lado a lado, com os mesmos dados.',
  'comparar-financiamentos': 'Duas propostas com entrada, prazo, taxa e custos diferentes.',
  'quanto-posso-financiar': 'Comece pela parcela que cabe no orçamento.',
  'amortizar-ou-investir': 'Amortização extra contra investir o mesmo dinheiro.',
  'descobrir-taxa-de-juros': 'A taxa e o CET por trás do "N vezes de R$ X".',
  'antecipacao-de-parcelas': 'Desconto dos juros, novo saldo e nova tabela.',
  'parcelas-em-atraso': 'Multa, juros de mora e total exigível do saldo.',
  'portabilidade-de-financiamento': 'Nova parcela, economia e retorno dos custos da troca.',
  'alugar-ou-comprar': 'Patrimônio de quem compra financiado × quem aluga e investe.'
}

// Formato ilustrativo das barras (não são valores calculados).
function bars(slug) {
  const n = 24
  const range = Array.from({ length: n }, (_, k) => k / (n - 1))
  if (slug === 'tabela-price' || slug === 'descobrir-taxa-de-juros' || slug === 'quanto-posso-financiar') return range.map(() => 0.55)
  if (slug === 'tabela-sac' || slug === 'portabilidade-de-financiamento') return range.map(t => 0.8 - 0.45 * t)
  if (slug === 'price-ou-sac' || slug === 'comparar-financiamentos') return range.map((t, k) => (k % 2 ? 0.55 : 0.8 - 0.45 * t))
  if (slug === 'parcelas-intermediarias' || slug === 'amortizar-ou-investir') return range.map((t, k) => (k % 8 === 7 ? 0.95 : 0.55 - 0.12 * Math.floor(k / 8)))
  if (slug === 'antecipacao-de-parcelas' || slug === 'parcelas-em-atraso') return range.map((t, k) => (k > 17 ? 0.25 : 0.55))
  if (slug === 'alugar-ou-comprar') return range.map((t, k) => (k % 2 ? 0.25 + 0.6 * t : 0.3 + 0.5 * t))
  return range.map(t => 0.22 + 0.7 * (t * t * (3 - 2 * t)))
}

function html(page) {
  const values = bars(page.slug)
  const barHtml = values.map(v => '<i style="height:' + Math.round(v * 100) + '%"></i>').join('')
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>' +
    '*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;font-family:Inter,sans-serif;color:#fff;' +
    'background:radial-gradient(circle at 85% 10%,#6f6ae0 0,transparent 45%),linear-gradient(135deg,#2f2b8f,#4a45c2 55%,#5b56d6);' +
    'padding:64px 72px;display:grid;grid-template-columns:1fr 330px;gap:48px;align-items:center;overflow:hidden}' +
    '.brand{display:flex;align-items:center;gap:14px;font:700 28px Manrope,Inter,sans-serif;letter-spacing:-.01em;margin-bottom:40px}' +
    '.brand b{background:rgba(255,255,255,.18);border-radius:999px;padding:4px 14px;font-size:20px;font-weight:700}' +
    '.mark{width:48px;height:48px;border-radius:12px;background:#fff;display:grid;place-items:center}' +
    'h1{font:800 64px/1.06 Manrope,Inter,sans-serif;letter-spacing:-.025em;margin-bottom:24px}' +
    'p{font-size:27px;line-height:1.4;color:rgba(255,255,255,.86);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.foot{position:absolute;left:72px;bottom:44px;font-size:22px;color:rgba(255,255,255,.75)}' +
    '.chart{height:330px;display:flex;align-items:flex-end;gap:5px;padding:24px;border-radius:24px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2)}' +
    '.chart i{flex:1;border-radius:5px 5px 2px 2px;background:linear-gradient(#fff,rgba(255,255,255,.55))}' +
    '</style></head><body><div><div class="brand"><span class="mark"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4a45c2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15l4-4 3 3 5-6"/></svg></span>' +
    esc(SITE_NAME.replace(' Avançada', '')) + ' <b>Avançada</b></div><h1>' + esc(page.h1) + '</h1><p>' + esc(TAGLINES[page.slug] ?? page.description) + '</p></div>' +
    '<div class="chart" aria-hidden="true">' + barHtml + '</div><div class="foot">Grátis · sem cadastro · codykoinabox.github.io/calculadora-price</div></body></html>'
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await mkdir(path.join(root, 'public', 'og'), { recursive: true })
for (const page of SEO_PAGES) {
  await tab.setContent(html(page), { waitUntil: 'load' })
  const file = path.join(root, 'public', ogImageFile(page))
  await tab.screenshot({ path: file, type: 'jpeg', quality: 86 })
  console.log(file)
}
await browser.close()
