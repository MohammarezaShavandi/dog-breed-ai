#!/usr/bin/env node
/**
 * Translation checks (no dependencies):  node scripts/check-i18n.mjs
 *  - en.json and fa.json have exactly the same keys
 *  - every {placeholder} appears in both languages
 *  - no empty value (except the intentionally empty English headline tail)
 *  - Persian values contain Persian text, except an explicit list of brand names, units and code
 * (Typos in keys used by the code are caught earlier by TypeScript: TKey is derived from en.json.)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n')
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'))
const fa = JSON.parse(fs.readFileSync(path.join(dir, 'fa.json'), 'utf8'))

const EMPTY_OK = new Set(['home.hero.b'])
// Persian values that are deliberately Latin (brand names, code, a unit label, the "switch to English" link)
const LATIN_OK = new Set(['model.train.axis', 'about.node.api', 'about.node.apiD1', 'about.node.apiD2', 'about.node.onnx', 'about.node.report', 'lang.suggest', 'lang.suggestAction', 'lang.switchLabel', 'cmp.pct', 'model.plot.na'])
const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')
const problems = []

const kEn = Object.keys(en), kFa = Object.keys(fa)
for (const k of kEn) if (!(k in fa)) problems.push(`missing in fa: ${k}`)
for (const k of kFa) if (!(k in en)) problems.push(`missing in en: ${k}`)
for (const k of kEn) {
  if (!(k in fa)) continue
  if (ph(en[k]) !== ph(fa[k])) problems.push(`placeholder mismatch: ${k} (${ph(en[k])} vs ${ph(fa[k])})`)
  if (!EMPTY_OK.has(k) && (en[k].trim() === '' || fa[k].trim() === '')) problems.push(`empty value: ${k}`)
  if (!LATIN_OK.has(k) && fa[k] && !/[\u0600-\u06FF]/.test(fa[k])) problems.push(`Persian value has no Persian text: ${k} = ${fa[k]}`)
}
if (problems.length) {
  console.error(problems.join('\n'))
  console.error(`\ni18n check FAILED (${problems.length} problem${problems.length > 1 ? 's' : ''})`)
  process.exit(1)
}
console.log(`i18n check passed: ${kEn.length} keys, identical in English and Persian`)
