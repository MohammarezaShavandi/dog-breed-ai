import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LANG_KEY } from '../i18n'
import { useLang } from '../i18n/LanguageProvider'

let handledFirstLoad = false

/** Remembers the visitor's language. On the first page load only, sends someone who previously chose another language there.
 *  A first-time visitor whose browser is Persian gets a polite banner (in Persian) instead of a forced redirect. */
export function LangPrefs() {
  const { lang, t, switchTo } = useLang()
  const navigate = useNavigate()
  const [banner, setBanner] = useState(false)

  useEffect(() => {
    if (handledFirstLoad) return
    handledFirstLoad = true
    try {
      const pref = localStorage.getItem(LANG_KEY)
      if ((pref === 'fa' || pref === 'en') && pref !== lang) navigate(switchTo, { replace: true })
      else if (!pref && lang === 'en' && navigator.language.toLowerCase().startsWith('fa') && !sessionStorage.getItem('pawlens-banner')) setBanner(true)
    } catch { /* storage blocked: no preference to apply */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dismiss = () => {
    setBanner(false)
    try { sessionStorage.setItem('pawlens-banner', '1') } catch { /* ignore */ }
  }

  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          dir="rtl" lang="fa"
          initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}
          className="relative z-30 flex items-center justify-center gap-4 bg-amber-500 px-4 py-2.5 text-sm text-ink-950"
        >
          <span>{t('lang.suggest')}</span>
          <Link to={switchTo} onClick={() => { try { localStorage.setItem(LANG_KEY, 'fa') } catch { /* ignore */ } }} className="rounded-full bg-ink-950 px-3 py-1 font-medium text-cream-50">
            {t('lang.suggestAction')}
          </Link>
          <button onClick={dismiss} aria-label={t('lang.dismiss')} className="absolute end-3 rounded-full p-1 hover:bg-ink-950/10"><X className="h-4 w-4" aria-hidden /></button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
