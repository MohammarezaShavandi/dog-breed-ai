import { site } from '../config/site'
import { useT } from '../i18n/LanguageProvider'
import { LocalLink } from './LocalLink'

export function Logo({ light = true }: { light?: boolean }) {
  const t = useT()
  return (
    <LocalLink to="/" className="group flex items-center gap-2.5" aria-label={`${site.name} ${t('nav.home')}`}>
      <svg viewBox="0 0 64 64" className="h-9 w-9 transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105" aria-hidden>
        <rect width="64" height="64" rx="16" fill="#E39A2D" />
        <circle cx="32" cy="36" r="12" fill="none" stroke="#0B1322" strokeWidth="5" />
        <circle cx="32" cy="36" r="3.5" fill="#0B1322" />
        <circle cx="19" cy="20" r="3.6" fill="#0B1322" />
        <circle cx="32" cy="15" r="3.6" fill="#0B1322" />
        <circle cx="45" cy="20" r="3.6" fill="#0B1322" />
      </svg>
      <span dir="ltr" className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-cream-50' : 'text-ink-900'}`}>{site.name}</span>
    </LocalLink>
  )
}
