import { PawPrint } from 'lucide-react'
import { useState } from 'react'
import { breedImageUrl, breedName, type Breed } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'
import { cn } from '../utils/format'

/** Reference photo for a breed (public/breeds/<slug>.jpg). Shows a neutral tile with the breed's name if the file is missing. */
export function BreedImage({ breed, className, eager = false }: { breed: Breed; className?: string; eager?: boolean }) {
  const { lang, t } = useLang()
  const [failed, setFailed] = useState(false)
  const name = breedName(breed, lang)
  if (failed) {
    return (
      <div className={cn('grid aspect-[4/3] w-full place-items-center bg-ink-800 text-cream-200/70', className)} role="img" aria-label={t('breed.imgMissing', { name })}>
        <div className="text-center">
          <PawPrint className="mx-auto h-6 w-6 text-amber-500" aria-hidden />
          <p className="mt-1 px-2 font-display text-sm">{name}</p>
        </div>
      </div>
    )
  }
  return (
    <img
      src={breedImageUrl(breed)}
      alt={t('breed.imgAlt', { name })}
      width={640}
      height={480}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('aspect-[4/3] w-full object-cover', className)}
    />
  )
}
