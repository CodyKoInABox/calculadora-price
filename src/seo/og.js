/** Imagem de compartilhamento de cada página (gerada por scripts/og-images.mjs). */
import { SITE_URL } from './pages.js'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

/** Caminho dentro de public/ ('og/tabela-sac.jpg'; início = 'og/inicio.jpg'). */
export const ogImageFile = page => 'og/' + (page.slug || 'inicio') + '.jpg'
/** URL absoluta da imagem (o 404 usa a do início). */
export const ogImageUrl = page => SITE_URL + ogImageFile(page.slug == null ? { slug: '' } : page)
