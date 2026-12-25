#!/usr/bin/env node
/**
 * Post-build SEO step (no dependencies):  node scripts/generate-seo.mjs [--dist dist]
 *
 * The site is a single-page app in two languages (English at /, Persian at /fa/). Crawlers that do not run JavaScript, and
 * social-media link previews, would only see an empty page. For every route in BOTH languages this writes a static HTML shell
 * with the right <html lang/dir>, <title>, description, canonical, hreflang alternates, Open Graph/Twitter tags and readable
 * fallback text inside #root (React replaces it on load), plus sitemap.xml (with language alternates) and robots.txt.
 * Set VITE_SITE_URL (environment or .env) or canonical/hreflang/sitemap are skipped because they need absolute URLs.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const distDir = path.resolve(argv.includes('--dist') ? argv[argv.indexOf('--dist') + 1] : path.join(root, 'dist'))

function envFromFiles(key) {
  for (const f of ['.env.production.local', '.env.production', '.env.local', '.env']) {
    const p = path.join(root, f)
    if (!fs.existsSync(p)) continue
    const m = fs.readFileSync(p, 'utf8').match(new RegExp(`^${key}=(.*)$`, 'm'))
    if (m && m[1].trim()) return m[1].trim().replace(/^["']|["']$/g, '')
  }
  return ''
}
const siteUrl = (process.env.VITE_SITE_URL || envFromFiles('VITE_SITE_URL')).replace(/\/+$/, '')
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'))
const pages = read('src/seo/pages.json')
const i18n = { en: read('src/i18n/en.json'), fa: read('src/i18n/fa.json') }
const breeds = read('src/data/breeds.json').sort((a, b) => a.name.localeCompare(b.name))
const baseFile = path.join(distDir, 'index.html')
if (!fs.existsSync(baseFile)) {
  console.error(`generate-seo: ${baseFile} not found. Run "vite build" first.`)
  process.exit(1)
}
const baseHtml = fs.readFileSync(baseFile, 'utf8')

const BASE = (process.env.VITE_BASE || '/').replace(/\/$/, '')
const LANGS = ['en', 'fa']
const LOCALE = { en: 'en_US', fa: 'fa_IR' }
const DEFAULT_IMAGE = '/og-default.png'
const NOSCRIPT = { en: 'Please enable JavaScript to use PawLens.', fa: 'برای استفاده از PawLens لطفاً جاوااسکریپت را فعال کنید.' }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const tr = (lang, key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), i18n[lang][key] ?? i18n.en[key] ?? key)
const prefix = (lang, p) => (lang === 'en' ? p : p === '/' ? '/fa' : `/fa${p}`)
const abs = (lang, p) => `${siteUrl}${prefix(lang, p)}`
const sepOf = (lang) => (lang === 'fa' ? '، ' : ', ')
const bname = (b, lang) => (lang === 'fa' ? b.fa.name : b.name)

function fillBreed(tpl, b, lang) {
  const t = b[lang]
  return tpl.replace('{name}', bname(b, lang)).replace('{description}', t.description).replace('{origin}', t.origin)
    .replace('{size}', tr(lang, `size.${b.size}`)).replace('{temperament}', t.temperament.join(sepOf(lang)).toLowerCase())
}

function routes() {
  const list = []
  for (const [p, byLang] of Object.entries(pages.pages)) {
    for (const lang of LANGS) list.push({ lang, path: p, ...byLang[lang], image: DEFAULT_IMAGE })
  }
  for (const b of breeds) {
    for (const lang of LANGS) {
      list.push({ lang, path: `/breeds/${b.slug}`, h1: bname(b, lang), title: fillBreed(pages.breed[lang].title, b, lang),
        description: fillBreed(pages.breed[lang].description, b, lang), image: fs.existsSync(path.join(distDir, 'breeds', `${b.slug}.jpg`)) ? `/breeds/${b.slug}.jpg` : DEFAULT_IMAGE, breed: b })
    }
  }
  return list
}

function fallback(r) {
  const { lang } = r
  const nav = [['/', 'nav.home'], ['/detect', 'nav.detect'], ['/breeds', 'nav.breeds'], ['/model', 'nav.model'], ['/about', 'nav.project'], ['/me', 'nav.me']]
  const navHtml = `<nav>${nav.map(([p, k]) => `<a href="${BASE}${prefix(lang, p)}">${esc(tr(lang, k))}</a>`).join(' · ')}</nav>`
  const other = lang === 'en' ? 'fa' : 'en'
  const switchHtml = `<p><a href="${BASE}${prefix(other, r.path)}" hreflang="${other}" lang="${other}">${esc(tr(lang, 'lang.switchLabel'))}</a></p>`
  let body = `<h1>${esc(r.h1)}</h1><p>${esc(r.description)}</p>`
  if (r.path === '/breeds') {
    body += `<ul>${breeds.map((b) => `<li><a href="${BASE}${prefix(lang, `/breeds/${b.slug}`)}">${esc(bname(b, lang))}</a>: ${esc(b[lang].origin)}, ${esc(tr(lang, `size.${b.size}`).toLowerCase())}</li>`).join('')}</ul>`
  }
  if (r.breed) {
    const b = r.breed
    const t = b[lang]
    body += `<dl><dt>${esc(tr(lang, 'breed.fact.origin'))}</dt><dd>${esc(t.origin)}</dd><dt>${esc(tr(lang, 'breed.fact.size'))}</dt><dd>${esc(tr(lang, `size.${b.size}`))}</dd>` +
      `<dt>${esc(tr(lang, 'breed.fact.temperament'))}</dt><dd>${esc(t.temperament.join(sepOf(lang)))}</dd>` +
      `<dt>${esc(tr(lang, 'breed.meter.energy'))}</dt><dd>${esc(tr(lang, `energy.${b.energy}`))}</dd><dt>${esc(tr(lang, 'breed.meter.grooming'))}</dt><dd>${esc(tr(lang, `grooming.${b.grooming}`))}</dd>` +
      `<dt>${esc(tr(lang, 'breed.fact.living'))}</dt><dd>${esc(tr(lang, `living.${b.living}`))}</dd><dt>${esc(tr(lang, 'breed.fact.look'))}</dt><dd>${esc(t.physical)}</dd></dl>` +
      `<p><a href="${BASE}${prefix(lang, '/breeds')}">${esc(tr(lang, 'breed.all'))}</a></p>`
  }
  return `<main dir="${lang === 'fa' ? 'rtl' : 'ltr'}" style="max-width:48rem;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;color:#0B1322;line-height:1.7">${body}${navHtml}${switchHtml}<noscript><p>${esc(NOSCRIPT[lang])}</p></noscript></main>`
}

function head(r) {
  const t = [`<title>${esc(r.title)}</title>`, `<meta name="description" content="${esc(r.description)}" />`]
  if (siteUrl) {
    t.push(`<link rel="canonical" href="${esc(abs(r.lang, r.path))}" />`)
    for (const l of LANGS) t.push(`<link rel="alternate" hreflang="${l}" href="${esc(abs(l, r.path))}" />`)
    t.push(`<link rel="alternate" hreflang="x-default" href="${esc(abs('en', r.path))}" />`)
  }
  const alt = r.lang === 'en' ? 'fa' : 'en'
  t.push(`<meta property="og:type" content="website" />`, `<meta property="og:title" content="${esc(r.title)}" />`, `<meta property="og:description" content="${esc(r.description)}" />`,
    `<meta property="og:site_name" content="${esc(pages.siteName)}" />`, `<meta property="og:locale" content="${LOCALE[r.lang]}" />`, `<meta property="og:locale:alternate" content="${LOCALE[alt]}" />`)
  if (siteUrl) t.push(`<meta property="og:url" content="${esc(abs(r.lang, r.path))}" />`, `<meta property="og:image" content="${esc(siteUrl + r.image)}" />`)
  t.push(`<meta name="twitter:card" content="${siteUrl ? 'summary_large_image' : 'summary'}" />`, `<meta name="twitter:title" content="${esc(r.title)}" />`, `<meta name="twitter:description" content="${esc(r.description)}" />`)
  if (siteUrl) t.push(`<meta name="twitter:image" content="${esc(siteUrl + r.image)}" />`)
  return t.map((x) => `    ${x}`).join('\n')
}

function render(r) {
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="twitter:[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>\s*/gi, '')
  html = html.replace(/<html[^>]*>/i, r.lang === 'fa' ? '<html lang="fa" dir="rtl">' : '<html lang="en" dir="ltr">')
  html = html.replace('</head>', `${head(r)}\n  </head>`)
  if (!/<div id="root"><\/div>/.test(html)) throw new Error('generate-seo: <div id="root"></div> not found in dist/index.html')
  return html.replace('<div id="root"></div>', `<div id="root">${fallback(r)}</div>`)
}

const all = routes()
for (const r of all) {
  const p = prefix(r.lang, r.path)
  const file = p === '/' ? baseFile : path.join(distDir, p.replace(/^\//, ''), 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, render(r), 'utf8')
}

if (siteUrl) {
  const day = new Date().toISOString().slice(0, 10)
  const entries = all.map((r) => {
    const alts = [...LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(abs(l, r.path))}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(abs('en', r.path))}"/>`].join('')
    return `  <url><loc>${esc(abs(r.lang, r.path))}</loc><lastmod>${day}</lastmod>${alts}</url>`
  }).join('\n')
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>\n`)
  fs.writeFileSync(path.join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`)
} else {
  fs.writeFileSync(path.join(distDir, 'robots.txt'), 'User-agent: *\nAllow: /\n')
  console.warn('generate-seo: VITE_SITE_URL is not set, so canonical/hreflang URLs, social-image URLs and sitemap.xml were skipped.')
}
console.log(`generate-seo: wrote ${all.length} static pages (${all.length / 2} per language)${siteUrl ? ', sitemap.xml and robots.txt' : ' and robots.txt'} in ${distDir}`)
