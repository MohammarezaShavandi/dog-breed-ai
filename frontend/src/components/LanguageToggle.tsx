import { Languages } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LANG_KEY, type Lang } from '../i18n'
import { useLang } from '../i18n/LanguageProvider'
import { cn } from '../utils/format'

/** Switches to the same page in the other language and remembers the choice. */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, t, switchTo } = useLang()
  const next: Lang = lang === 'en' ? 'fa' : 'en'
  return (
    <Link
      to={switchTo}
      hrefLang={next}
      lang={next}
      aria-label={t('lang.switchAria')}
      onClick={() => { try { localStorage.setItem(LANG_KEY, next) } catch { /* storage may be blocked */ } }}
      className={cn('inline-flex h-10 items-center gap-2 rounded-full border border-cream-50/20 px-3.5 text-sm font-medium text-cream-100 transition-colors hover:border-amber-400 hover:text-amber-400', className)}
    >
      <Languages className="h-4 w-4" aria-hidden />
      <span>{t('lang.switchLabel')}</span>
    </Link>
  )
}
