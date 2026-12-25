let locale = 'en-US'
let notProvided = 'Not provided'

/** Called by LanguageProvider before children render, so every formatter below follows the page language. */
export function setFormatLocale(l: string, np: string) {
  locale = l
  notProvided = np
}

/** The localised "Not provided" text. A formatter returns exactly this string for a missing value. */
export const np = () => notProvided

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

const num = (n: number, min: number, max: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: min, maximumFractionDigits: max }).format(n)
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

export function percent(x: number | null | undefined, digits = 1): string {
  return isNum(x) ? `${num(x * 100, digits, digits)}${locale.startsWith('fa') ? '٪' : '%'}` : notProvided
}

export function integer(x: number | null | undefined): string {
  return isNum(x) ? num(x, 0, 0) : notProvided
}

export function decimal(x: number | null | undefined, digits = 2, unit = ''): string {
  return isNum(x) ? `${num(x, digits, digits)}${unit}` : notProvided
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}
