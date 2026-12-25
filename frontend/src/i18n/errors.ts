import { MAX_UPLOAD_MB } from '../utils/validation'
import { hasKey, type TKey, type Vars } from './index'

/** Localised text for an error code; server messages are English, so they are used only for codes without a translation. */
export function errorText(t: (k: TKey, v?: Vars) => string, code: string, fallback?: string): string {
  const key = `err.${code}`
  if (hasKey(key)) return t(key, { mb: MAX_UPLOAD_MB })
  return fallback ?? t('err.unknown')
}
