import { ImagePlus, UploadCloud } from 'lucide-react'
import { useRef, useState } from 'react'
import { useT } from '../i18n/LanguageProvider'
import { cn, integer } from '../utils/format'
import { ACCEPT, MAX_UPLOAD_MB } from '../utils/validation'
import { Button } from './ui/Button'

export function DropZone({ onFile, disabled = false }: { onFile: (file: File) => void; disabled?: boolean }) {
  const t = useT()
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const take = (files: FileList | null) => {
    const file = files?.[0]
    if (file) onFile(file)
    if (inputRef.current) inputRef.current.value = '' // allow choosing the same file again
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled) take(e.dataTransfer.files) }}
      className={cn(
        'relative flex min-h-[320px] flex-col items-center justify-center gap-4 overflow-hidden rounded-xl2 border-2 border-dashed p-8 text-center transition-all duration-300',
        dragging ? 'scale-[1.02] border-amber-500 bg-amber-400/15' : 'border-ink-900/25 bg-cream-50',
        disabled && 'opacity-60',
      )}
    >
      <span className={cn('relative grid h-16 w-16 place-items-center rounded-full transition-colors', dragging ? 'bg-amber-500 text-ink-950' : 'bg-ink-900 text-amber-400')}>
        {!dragging && <span className="absolute inset-0 animate-ping rounded-full bg-amber-500/20" aria-hidden />}
        {dragging ? <ImagePlus className="relative h-7 w-7" aria-hidden /> : <UploadCloud className="relative h-7 w-7" aria-hidden />}
      </span>
      <div>
        <p className="font-display text-xl font-semibold text-ink-900">{dragging ? t('drop.titleActive') : t('drop.title')}</p>
        <p className="mt-1 text-sm text-mist-600">{t('drop.hint', { mb: integer(MAX_UPLOAD_MB) })}</p>
      </div>
      <input ref={inputRef} id="dog-photo" type="file" accept={ACCEPT} className="sr-only" disabled={disabled} onChange={(e) => take(e.target.files)} />
      <Button variant="dark" disabled={disabled} onClick={() => inputRef.current?.click()} type="button">{t('drop.choose')}</Button>
    </div>
  )
}
