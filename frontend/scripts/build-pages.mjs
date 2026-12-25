// Builds the static demo for GitHub Pages: npm run build:pages
import { execSync } from 'node:child_process'
import fs from 'node:fs'

const base = process.env.VITE_BASE || '/dog-breed-ai/'
const env = {
  ...process.env,
  VITE_INFERENCE: 'browser',
  VITE_BASE: base,
  VITE_SITE_URL: process.env.VITE_SITE_URL || `https://mohammadrezashavandi.github.io${base.replace(/\/$/, '')}`,
}
fs.cpSync('../backend/app/models', 'public/model', { recursive: true, filter: (p) => !p.includes('backup') })
execSync('npm run build', { stdio: 'inherit', env })
fs.copyFileSync('dist/index.html', 'dist/404.html')
