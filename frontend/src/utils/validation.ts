const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']
const IN_BROWSER = import.meta.env.VITE_INFERENCE === 'browser'
const EXT = /\.(jpe?g|png|webp)$/i

export const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB ?? 8)
export const ACCEPT = IN_BROWSER ? 'image/*' : '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'

export type FileProblem = 'invalid_type' | 'empty' | 'too_large'

/** Returns the problem code (translated in the UI as err.<code>), or null when the file looks acceptable. The server validates again. */
export function validateImage(file: File): FileProblem | null {
  // Some phone pickers give no type at all; the decoder has the final word then.
  if (file.type && !(IN_BROWSER && file.type.startsWith('image/')) && !ALLOWED.includes(file.type) && !EXT.test(file.name)) return 'invalid_type'
  if (file.size === 0) return 'empty'
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return 'too_large'
  return null
}
