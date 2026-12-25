import { ButtonLink } from '../components/ui/Button'
import { Container } from '../components/ui/Primitives'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLang } from '../i18n/LanguageProvider'

export default function NotFound() {
  const { t } = useLang()
  usePageMeta({ title: `404 | PawLens`, description: t('nf.text'), path: '/404' })
  return (
    <Container className="py-28 text-center">
      <p className="font-display text-6xl font-semibold text-amber-600">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold">{t('nf.title')}</h1>
      <p className="mt-2 text-mist-600">{t('nf.text')}</p>
      <ButtonLink to="/" className="mt-8">{t('nf.btn')}</ButtonLink>
    </Container>
  )
}
