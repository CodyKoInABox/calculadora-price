/**
 * Plugin do Vite: escreve um HTML estático por página de src/seo/pages.js
 * (dist/<slug>/index.html) e o 404.html, todos a partir do index.html do build,
 * com o app já renderizado dentro do #root (o navegador hidrata),
 * mais sitemap.xml e robots.txt.
 * Roda dentro do npm run build; não precisa de passo extra no deploy.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { build as viteBuild } from 'vite'
import path from 'node:path'
import { HOME_PAGE, NOT_FOUND_PAGE, SEO_PAGES } from '../src/seo/pages.js'
import { fillTemplate, pageFile, renderRobots, renderSitemap } from '../src/seo/render.js'

/** Endereço que o app vê ao abrir a página (com o preset, como o main.jsx faz). */
function renderUrl(page) {
  const base = '/calculadora-price/'
  if (page.slug == null) return base + 'nao-encontrada/'
  return base + (page.slug ? page.slug + '/' : '') + (page.preset ? '?' + page.preset : '')
}

/** Compila src/entry-server.jsx só para o Node e devolve renderApp(url). */
async function loadRenderer(root) {
  const ssrDir = path.join(root, 'node_modules', '.seo-ssr')
  await viteBuild({
    root,
    logLevel: 'error',
    build: {
      ssr: 'src/entry-server.jsx',
      outDir: ssrDir,
      emptyOutDir: true,
      copyPublicDir: false,
      // Um arquivo só, para as telas lazy serem carregadas pelo prerender.
      rollupOptions: { output: { codeSplitting: false } }
    }
  })
  const mod = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)
  await rm(ssrDir, { recursive: true, force: true })
  return mod.renderApp
}

const EMPTY_ROOT = '<div id="root"></div>'

/** Põe o app renderizado dentro do #root vazio. */
function withApp(html, appHtml) {
  if (!html.includes(EMPTY_ROOT)) throw new Error('HTML sem <div id="root"></div> vazio')
  return html
    .replace(EMPTY_ROOT, () => '<div id="root">' + appHtml + '</div>')
    .replace(/<!--seo:root:start-->[\s\S]*?<!--seo:root:end-->/, '')
}

export default function seoPages() {
  let outDir = 'dist'
  let root = process.cwd()
  let isBuild = false
  let isSsr = false
  return {
    name: 'calculadora-seo-pages',
    configResolved(config) {
      root = config.root
      outDir = path.resolve(config.root, config.build.outDir)
      isBuild = config.command === 'build'
      isSsr = Boolean(config.build.ssr)
    },
    transformIndexHtml(html) {
      if (isSsr) return html
      return fillTemplate(html, HOME_PAGE)
    },
    async closeBundle() {
      if (!isBuild || isSsr) return
      const template = await readFile(path.join(outDir, 'index.html'), 'utf8')
      const renderApp = await loadRenderer(root)
      const outputs = [...SEO_PAGES.map(page => [pageFile(page), page]), ['404.html', NOT_FOUND_PAGE]]
      for (const [file, page] of outputs) {
        const target = path.join(outDir, file)
        await mkdir(path.dirname(target), { recursive: true })
        await writeFile(target, withApp(fillTemplate(template, page), await renderApp(renderUrl(page))))
      }
      const today = new Date().toISOString().slice(0, 10)
      await writeFile(path.join(outDir, 'sitemap.xml'), renderSitemap(today))
      await writeFile(path.join(outDir, 'robots.txt'), renderRobots())
    }
  }
}
