import { useHealth } from '../hooks/useApi'
import { useT } from '../i18n/LanguageProvider'
import { cn, integer } from '../utils/format'

/** Honest live status of the backend and model; never claims "online" without an answer from the API. */
export function ApiStatus({ className }: { className?: string }) {
  const t = useT()
  const { data, loading } = useHealth()
  const online = data?.status === 'ok' && data.model_loaded
  const label = loading ? t('status.checking') : online
    ? (data?.num_classes ? t('status.onlineBreeds', { n: integer(data.num_classes) }) : t('status.online'))
    : t('status.offline')
  return (
    <span
      className={cn('inline-flex items-center gap-2 rounded-full border border-cream-50/15 bg-cream-50/5 px-3 py-1.5 text-xs font-medium text-cream-100', className)}
      role="status"
    >
      <span className="relative flex h-2 w-2">
        {online && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage-500 opacity-60" aria-hidden />}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', loading ? 'animate-pulse bg-mist-400' : online ? 'bg-sage-500' : 'bg-amber-500')} aria-hidden />
      </span>
      {label}
    </span>
  )
}
