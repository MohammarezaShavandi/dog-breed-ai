import { breedName, breedPath, type Breed } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'
import { cn } from '../utils/format'
import { BreedImage } from './BreedImage'
import { LocalLink } from './LocalLink'

/** Slow, endless strip of breed photos linking to their pages. Pauses on hover; stops under reduced motion (see index.css). */
export function Marquee({ items, reverse = false }: { items: Breed[]; reverse?: boolean }) {
  const { lang } = useLang()
  const row = (hidden: boolean) =>
    items.map((b) => (
      <LocalLink
        key={`${hidden ? 'b' : 'a'}-${b.slug}`}
        to={breedPath(b)}
        tabIndex={hidden ? -1 : 0}
        aria-hidden={hidden || undefined}
        className="group relative block w-44 shrink-0 overflow-hidden rounded-xl border border-ink-900/10 bg-cream-50 shadow-soft"
      >
        <BreedImage breed={b} className="transition-transform duration-500 group-hover:scale-110" />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/80 to-transparent px-2.5 pb-1.5 pt-6 text-xs font-medium text-cream-50">{breedName(b, lang)}</span>
      </LocalLink>
    ))
  return (
    <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <div className={cn('flex w-max gap-4 hover:[animation-play-state:paused]', reverse ? 'animate-marquee-rev rtl:animate-marquee-rev-rtl' : 'animate-marquee rtl:animate-marquee-rtl')}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
