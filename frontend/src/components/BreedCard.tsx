import { breedName, breedPath, breedText, type Breed } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'
import { BreedImage } from './BreedImage'
import { LocalLink } from './LocalLink'
import { Badge } from './ui/Primitives'

export function BreedCard({ breed, eager = false }: { breed: Breed; eager?: boolean }) {
  const { lang, t } = useLang()
  const text = breedText(breed, lang)
  return (
    <LocalLink to={breedPath(breed)} className="group block h-full overflow-hidden rounded-xl2 border border-ink-900/10 bg-cream-50 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift">
      <div className="overflow-hidden"><BreedImage breed={breed} eager={eager} className="transition-transform duration-700 ease-out group-hover:scale-110" /></div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">{breedName(breed, lang)}</h2>
          <Badge tone={breed.wild ? 'warn' : 'neutral'}>{breed.wild ? t('breeds.wild') : t(`size.${breed.size}`)}</Badge>
        </div>
        <p className="mt-1 text-sm text-mist-600">{text.origin}</p>
        <p className="mt-2 text-sm text-ink-700">{text.temperament.join(lang === 'fa' ? '، ' : ', ')}</p>
      </div>
    </LocalLink>
  )
}
