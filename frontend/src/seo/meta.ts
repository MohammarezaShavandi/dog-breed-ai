import pages from './pages.json'
import { translate, type Lang } from '../i18n'
import type { Breed } from '../data/breeds'

/** `path` is language-neutral ("/breeds/pug"); the page language adds the /fa prefix when building URLs. */
export interface PageMeta {
  title: string
  description: string
  path: string
  image?: string
}

export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/+$/, '')
export const siteName = pages.siteName
export const DEFAULT_IMAGE = '/og-default.png'

type StaticPath = keyof typeof pages.pages

export function pageMeta(path: StaticPath, lang: Lang): PageMeta {
  const m = pages.pages[path][lang]
  return { title: m.title, description: m.description, path, image: DEFAULT_IMAGE }
}

export function breedMeta(b: Breed, lang: Lang): PageMeta {
  const t = b[lang]
  const name = lang === 'fa' ? b.fa.name : b.name
  const fill = (tpl: string) =>
    tpl.replace('{name}', name).replace('{description}', t.description).replace('{origin}', t.origin)
      .replace('{size}', translate(lang, `size.${b.size}`)).replace('{temperament}', t.temperament.join(lang === 'fa' ? '، ' : ', ').toLowerCase())
  const tpl = pages.breed[lang]
  return { title: fill(tpl.title), description: fill(tpl.description), path: `/breeds/${b.slug}`, image: `/breeds/${b.slug}.jpg` }
}
