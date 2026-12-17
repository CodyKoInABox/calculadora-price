/**
 * Plugin do Vite: escreve um HTML estático por página de src/seo/pages.js
 * (dist/<slug>/index.html) e o 404.html, todos a partir do index.html do build,
 * mais sitemap.xml e robots.txt.
 * Roda dentro do npm run build; não precisa de passo extra no deploy.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { HOME_PAGE, NOT_FOUND_PAGE, SEO_PAGES } from '../src/seo/pages.js'
import { fillTemplate, pageFile, renderRobots, renderSitemap } from '../src/seo/render.js'

export default function seoPages() {
  let outDir = 'dist'
  let isBuild = false
  return {
    name: 'calculadora-seo-pages',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      isBuild = config.command === 'build'
    },
    transformIndexHtml(html) {
      return fillTemplate(html, HOME_PAGE)
    },
    async closeBundle() {
      if (!isBuild) return
      const template = await readFile(path.join(outDir, 'index.html'), 'utf8')
      const outputs = [...SEO_PAGES.map(page => [pageFile(page), page]), ['404.html', NOT_FOUND_PAGE]]
      for (const [file, page] of outputs) {
        const target = path.join(outDir, file)
        await mkdir(path.dirname(target), { recursive: true })
        await writeFile(target, fillTemplate(template, page))
      }
      const today = new Date().toISOString().slice(0, 10)
      await writeFile(path.join(outDir, 'sitemap.xml'), renderSitemap(today))
      await writeFile(path.join(outDir, 'robots.txt'), renderRobots())
    }
  }
}
