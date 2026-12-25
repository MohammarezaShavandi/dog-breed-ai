import browser from './browser.json'
import en from './en.json'
import fa from './fa.json'

export type Lang = 'en' | 'fa'
export type TKey = keyof typeof en
export type Vars = Record<string, string | number>

export const LANGS: Lang[] = ['en', 'fa']
export const LANG_KEY = 'pawlens-lang'
const inBrowser = import.meta.env.VITE_INFERENCE === 'browser'
const dictionaries: Record<Lang, Record<string, string>> = {
  en: { ...en, ...(inBrowser ? browser.en : {}) },
  fa: { ...fa, ...(inBrowser ? browser.fa : {}) },
}

export const dirOf = (lang: Lang): 'ltr' | 'rtl' => (lang === 'fa' ? 'rtl' : 'ltr')
export const localeOf = (lang: Lang) => (lang === 'fa' ? 'fa-IR' : 'en-US')
export const hasKey = (key: string): key is TKey => key in en

/** Looks the key up in the page language, then English, then returns the key itself so a gap is visible rather than blank. */
export function translate(lang: Lang, key: TKey, vars?: Vars): string {
  let s = dictionaries[lang][key] ?? dictionaries.en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
  return s
}

/** "/breeds" -> "/fa/breeds" for Persian, unchanged for English. */
export function localize(lang: Lang, path: string): string {
  if (lang === 'en') return path
  return path === '/' ? '/fa' : `/fa${path}`
}

/** The same page in the other language: "/fa/breeds/pug" <-> "/breeds/pug". */
export function counterpart(lang: Lang, pathname: string): string {
  if (lang === 'fa') return pathname.replace(/^\/fa(?=\/|$)/, '') || '/'
  return pathname === '/' ? '/fa' : `/fa${pathname}`
}
