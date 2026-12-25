import { useEffect } from 'react'
import { localize } from '../i18n'
import { useLang } from '../i18n/LanguageProvider'
import { SITE_URL, siteName, type PageMeta } from '../seo/meta'

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

const meta = (key: 'name' | 'property', name: string, content: string) =>
  setTag(`meta[${key}="${name}"]`, () => {
    const m = document.createElement('meta')
    m.setAttribute(key, name)
    return m
  }, 'content', content)

const link = (rel: string, href: string, hreflang?: string) =>
  setTag(`link[rel="${rel}"]${hreflang ? `[hreflang="${hreflang}"]` : ''}`, () => {
    const l = document.createElement('link')
    l.rel = rel
    if (hreflang) l.hreflang = hreflang
    return l
  }, 'href', href)

/** Keeps <title>, description, canonical, hreflang and social tags in sync with the current page and language (the static
 *  HTML shells written by scripts/generate-seo.mjs carry the same values for crawlers that do not run JavaScript). */
export function usePageMeta(m: PageMeta) {
  const { lang } = useLang()
  const { title, description, path, image } = m
  useEffect(() => {
    document.title = title
    meta('name', 'description', description)
    meta('property', 'og:title', title)
    meta('property', 'og:description', description)
    meta('property', 'og:site_name', siteName)
    meta('property', 'og:locale', lang === 'fa' ? 'fa_IR' : 'en_US')
    meta('name', 'twitter:title', title)
    meta('name', 'twitter:description', description)
    if (SITE_URL) {
      const url = `${SITE_URL}${localize(lang, path)}`
      link('canonical', url)
      link('alternate', `${SITE_URL}${localize('en', path)}`, 'en')
      link('alternate', `${SITE_URL}${localize('fa', path)}`, 'fa')
      link('alternate', `${SITE_URL}${localize('en', path)}`, 'x-default')
      meta('property', 'og:url', url)
      if (image) {
        meta('property', 'og:image', `${SITE_URL}${image}`)
        meta('name', 'twitter:image', `${SITE_URL}${image}`)
        meta('name', 'twitter:card', 'summary_large_image')
      }
    }
  }, [title, description, path, image, lang])
}
