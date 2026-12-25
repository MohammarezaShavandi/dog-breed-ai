import { Github } from 'lucide-react'
import { site } from '../config/site'
import { useT } from '../i18n/LanguageProvider'
import { np } from '../utils/format'
import { LocalLink } from './LocalLink'
import { Logo } from './Logo'
import { Container } from './ui/Primitives'

export function Footer() {
  const t = useT()
  return (
    <footer className="bg-ink-950 py-14 text-cream-200/80">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed">{t('footer.tagline', { name: site.name })}</p>
          </div>
          <nav aria-label={t('footer.explore')} className="text-sm">
            <p className="mb-3 font-semibold text-cream-50">{t('footer.explore')}</p>
            <ul className="space-y-2">
              <li><LocalLink className="hover:text-amber-400" to="/detect">{t('footer.link.detect')}</LocalLink></li>
              <li><LocalLink className="hover:text-amber-400" to="/breeds">{t('footer.link.breeds')}</LocalLink></li>
              <li><LocalLink className="hover:text-amber-400" to="/model">{t('footer.link.model')}</LocalLink></li>
              <li><LocalLink className="hover:text-amber-400" to="/about">{t('footer.link.about')}</LocalLink></li>
              <li><LocalLink className="hover:text-amber-400" to="/me">{t('footer.link.me')}</LocalLink></li>
            </ul>
          </nav>
          <div className="text-sm">
            <p className="mb-3 font-semibold text-cream-50">{t('footer.project')}</p>
            <ul className="space-y-2">
              <li>
                {site.githubUrl ? (
                  <a className="inline-flex items-center gap-2 hover:text-amber-400" href={site.githubUrl} target="_blank" rel="noreferrer">
                    <Github className="h-4 w-4" aria-hidden /> {t('footer.github')}
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2"><Github className="h-4 w-4" aria-hidden /> {t('footer.githubNP', { np: np() })}</span>
                )}
              </li>
              <li>{t('footer.data')}</li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-cream-50/10 pt-6 text-xs text-cream-200/60">{t('footer.copyright', { year: new Date().getFullYear(), name: site.name })}</p>
      </Container>
    </footer>
  )
}
