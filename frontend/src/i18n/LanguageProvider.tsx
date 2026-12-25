import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { setFormatLocale } from '../utils/format'
import { counterpart, dirOf, localeOf, localize, translate, type Lang, type TKey, type Vars } from './index'

interface LangContext {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: (key: TKey, vars?: Vars) => string
  localePath: (path: string) => string
  /** URL of the current page in the other language. */
  switchTo: string
}

const Ctx = createContext<LangContext | null>(null)

export function LanguageProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const { pathname } = useLocation()
  // Number/"Not provided" formatting must be right before any child renders.
  setFormatLocale(localeOf(lang), translate(lang, 'common.notProvided'))

  const value = useMemo<LangContext>(() => ({
    lang,
    dir: dirOf(lang),
    t: (key, vars) => translate(lang, key, vars),
    localePath: (p) => localize(lang, p),
    switchTo: counterpart(lang, pathname),
  }), [lang, pathname])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dirOf(lang)
  }, [lang])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLang(): LangContext {
  const c = useContext(Ctx)
  if (!c) throw new Error('useLang must be used inside <LanguageProvider>')
  return c
}

export const useT = () => useLang().t
