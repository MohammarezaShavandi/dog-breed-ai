import { motion, MotionConfig } from 'framer-motion'
import { Camera, Sun, ZoomIn } from 'lucide-react'
import { useLang } from '../i18n/LanguageProvider'

const DOGS = ['pug', 'golden-retriever', 'siberian-husky', 'beagle', 'samoyed', 'chow']

export function DetectShowcase() {
  const { lang } = useLang()
  const fa = lang === 'fa'
  const tips = [
    { Icon: Camera, text: fa ? 'یک سگ در هر عکس' : 'One dog per photo' },
    { Icon: Sun, text: fa ? 'نور خوب و بدون فیلتر' : 'Good light, no filters' },
    { Icon: ZoomIn, text: fa ? 'صورت و بدن واضح' : 'Face and body in view' },
  ]
  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-12 hidden rounded-3xl bg-gradient-to-br from-ink-900 to-ink-800 p-8 text-cream-50 lg:block">
        <div className="flex items-center justify-between gap-6">
          <h2 className="font-display text-2xl font-bold">{fa ? 'عکس خوب، حدس بهتر' : 'A better photo, a better guess'}</h2>
          <ul className="flex gap-3">
            {tips.map(({ Icon, text }) => <li key={text} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm"><Icon className="h-4 w-4 text-amber-400" aria-hidden />{text}</li>)}
          </ul>
        </div>
        <div className="mt-8 grid grid-cols-6 gap-4">
          {DOGS.map((slug, i) => (
            <motion.div key={slug} className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-white/10 text-3xl" whileHover={{ scale: 1.08, rotate: 0 }}
              animate={{ y: [0, -10, 0], rotate: i % 2 ? 2 : -2 }} transition={{ y: { repeat: Infinity, duration: 3, delay: i * 0.35 } }}>
              <span aria-hidden className="col-start-1 row-start-1">🐾</span>
              <img src={`${import.meta.env.BASE_URL}breeds/${slug}.jpg`} alt="" className="col-start-1 row-start-1 h-full w-full object-cover" onError={(e) => e.currentTarget.remove()} />
            </motion.div>
          ))}
        </div>
      </div>
    </MotionConfig>
  )
}
