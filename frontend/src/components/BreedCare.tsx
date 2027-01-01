// Friendly care guide built from each breed's traits and its breed group.
import { MotionConfig, motion } from 'framer-motion'
import { BookOpen, Footprints, HeartHandshake, Home, PawPrint, Scissors, Utensils } from 'lucide-react'
import { breedName, type Breed } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'

const has = (list: string, s: string) => list.split(' ').includes(s)
const FLAT = 'japanese-spaniel pekinese shih-tzu boston-bull french-bulldog pug boxer bull-mastiff affenpinscher brabancon-griffon blenheim-spaniel'
const DEEP = 'irish-wolfhound borzoi great-dane saint-bernard weimaraner irish-setter gordon-setter standard-poodle doberman german-shepherd scottish-deerhound bloodhound basset leonberg newfoundland great-pyrenees rhodesian-ridgeback bull-mastiff tibetan-mastiff boxer'
const PLUMP = 'labrador-retriever golden-retriever beagle pug basset cocker-spaniel rottweiler cardigan pembroke french-bulldog'
const BACK = 'basset dandie-dinmont pembroke cardigan pekinese'
const SIGHT = 'afghan-hound borzoi italian-greyhound whippet ibizan-hound saluki scottish-deerhound irish-wolfhound'
const SCENT = 'basset beagle bloodhound bluetick black-and-tan-coonhound walker-hound english-foxhound redbone otterhound rhodesian-ridgeback'

type Group = 'sight' | 'scent' | 'terrier' | 'gun' | 'herd' | 'guard' | 'spitz' | 'friend'
function groupOf(b: Breed): Group {
  const s = b.slug
  if (b.size === 'Toy') return 'friend'
  if (has(SIGHT, s)) return 'sight'
  if (has(SCENT, s)) return 'scent'
  if (/husky|malamute|samoyed|chow|keeshond|elkhound|eskimo/.test(s)) return 'spitz'
  if (/collie|sheepdog|shepherd|cardigan|pembroke|malinois|briard|kelpie|bouvier|groenendael/.test(s)) return 'herd'
  if (/mastiff|rottweiler|doberman|boxer|dane|bernard|newfoundland|pyrenees|leonberg|mountain|appenzeller|entlebucher|komondor|kuvasz|giant-schnauzer|standard-schnauzer/.test(s)) return 'guard'
  if (/tibetan-terrier/.test(s)) return 'friend'
  if (/terrier|airedale|cairn|dandie|miniature-schnauzer/.test(s)) return 'terrier'
  if (/retriever|setter|springer|pointer|vizsla|weimaraner|clumber|spaniel/.test(s) && !/japanese|blenheim/.test(s)) return 'gun'
  return 'friend'
}

const TEXT = {
  en: {
    title: 'Fancy bringing one home?', story: 'Where it comes from and what it’s like', home: 'Home sweet home', food: 'Feeding time', move: 'Burning energy', coat: 'Coat care', buy: 'Before you say yes', energyL: 'Energy', coatL: 'Grooming effort',
    note: 'This is general guidance based on breed traits. Every dog is its own character, so have a chat with a vet.',
    wild: 'Hold on! This is a wild animal, not a pet. Please don’t buy or keep one.',
    groups: {
      sight: ['Bred to spot prey and sprint after it.', 'Usually calm indoors and a rocket outdoors.', 'Train gently and go slow with small pets.'],
      scent: ['Bred to follow a trail for hours.', 'Friendly, sociable and very nose-driven.', 'Treats work wonders; be patient with recall. Often good with other dogs.'],
      terrier: ['Bred to chase out rats and other small animals.', 'Bold, lively and full of opinions.', 'Keep training short and fun; watch them around small pets.'],
      gun: ['Bred to help hunters find or fetch game.', 'Cheerful, eager and people-loving.', 'Learns well with praise and is often a great family dog.'],
      herd: ['Bred to move and watch over livestock.', 'Smart, alert and happiest with a job.', 'Give it brain games; it may try to herd children.'],
      guard: ['Bred for guarding, pulling or farm work.', 'Loyal, strong and protective.', 'Start socialising early and supervise it with small children.'],
      spitz: ['A northern type, built for cold, hauling or hunting.', 'Independent, hardy and often chatty.', 'Needs patient, consistent training and a secure yard.'],
      friend: ['Mostly kept as a companion, often with older working roots.', 'Likes being close to its people.', 'Gentle, early socialising helps it get on with kids and pets.'],
    },
    living: { apartment: 'Flat life suits it fine, as long as the walks happen.', adaptable: 'Flat or house both work if it gets to move enough.', house: 'A roomy home with a fenced yard would make its day.', rural: 'It really wants open space, not a tiny flat.' } as Record<string, string>,
    weather: { 'cold-sensitive': 'It feels the cold, so give it a cosy indoor bed.', 'heat-sensitive': 'Heat is tough on it: shade, water and cool-hour walks.', 'cold-loving': 'Chilly days are its favourite; protect it in summer.' } as Record<string, string>,
    size: { Toy: 'Tiny puppies need small, frequent meals.', Small: 'Small-breed food with little kibble is a good fit.', Medium: 'A complete food matched to age and activity does the job.', Large: 'Puppies need large-breed puppy food so they grow steadily.', Giant: 'Puppies need large-breed puppy food, and grown-ups eat a lot!' } as Record<string, string>,
    meals: 'Puppies eat 3–4 times a day, adults twice. Follow the pack, then fine-tune with your vet. Fresh water always. No chocolate, grapes, raisins, onion, xylitol or cooked bones.',
    energy: { low: 'A gentle stroll and a bit of play keep it happy.', moderate: 'Daily walks and playtime are just right.', high: 'Long walks plus games every single day.', 'very-high': 'This one hardly stops: several active sessions and puzzles.' } as Record<string, string>,
    groom: { low: 'A weekly brush usually does it.', moderate: 'Brush a few times a week.', high: 'Near-daily brushing, plus the odd salon visit.' } as Record<string, string>,
    flat: 'Flat face: overheating and breathing trouble are real risks.', deep: 'Deep chest: watch for bloat. A swollen belly is an emergency.', plump: 'Gains weight easily, so go easy on treats.', back: 'Long back: limit jumps and stairs.',
    always: 'Meet the puppy with its mum, ask for health and vaccine records, and budget for years of care. A shelter dog might be your best friend too.',
  },
  fa: {
    title: 'زندگی با این نژاد چطور است؟',
    story: 'با او آشنا شوید',
    home: 'کجا راحت‌تر است؟',
    food: 'غذا و آب',
    move: 'ورزش و بازی',
    coat: 'نظافت و مو',
    buy: 'اگر قصد خرید دارید',
    energyL: 'انرژی',
    coatL: 'زحمت نظافت',
    note: 'این‌ها راهنمایی کلی بر اساس ویژگی‌های نژاد است. هر سگ اخلاق خودش را دارد، پس با دامپزشک هم مشورت کنید.',
    wild: 'این حیوان وحشی است و خانگی نیست. لطفاً آن را نخرید و در خانه نگه ندارید.',
    meals: 'توله‌ها روزی ۳ تا ۴ بار و سگ‌های بالغ ۲ بار غذا می‌خورند. مقدار غذا را از روی راهنمای بسته شروع کنید و با نظر دامپزشک تنظیم کنید. آب تازه همیشه در دسترسش باشد. شکلات، انگور، کشمش، پیاز، زایلیتول و استخوان پخته به او ندهید.',
    flat: 'پوزه‌اش کوتاه است و زود گرمازده می‌شود یا نفسش می‌گیرد.',
    deep: 'قفسه‌ی سینه‌اش عمیق است و خطر نفخ معده دارد. اگر شکمش باد کرد، فوراً او را پیش دامپزشک ببرید.',
    plump: 'زود چاق می‌شود، پس تشویقی زیاد ندهید.',
    back: 'کمر بلندی دارد؛ نگذارید زیاد بپرد یا از پله بالا و پایین برود.',
    always: 'قبل از خرید، توله را کنار مادرش ببینید، سابقه‌ی سلامت و واکسنش را بپرسید و هزینه‌ی چند سال نگهداری را حساب کنید. سرپرستی از پناهگاه هم انتخاب خوبی است.',
    groups: { sight: ['این نژاد را برای دیدن شکار از دور و دویدن دنبالش پرورش داده‌اند. در خانه معمولاً آرام است، ولی بیرون عاشق دویدن است. با مهربانی آموزشش دهید و کم‌کم با حیوان‌های کوچک آشنایش کنید.'], scent: ['کارش دنبال کردن رد بو بوده و هنوز هم همه‌چیز را بو می‌کشد. خوش‌برخورد است و معمولاً با سگ‌های دیگر کنار می‌آید. برای اینکه وقتی صدایش می‌زنید برگردد، باید تشویقش کنید.'], terrier: ['این نژاد برای گرفتن موش و جانورهای کوچک پرورش یافته و هنوز هم نترس است. پرانرژی و کنجکاو است و گاهی لجبازی می‌کند. تمرین‌ها را کوتاه و همراه با بازی انجام دهید.'], gun: ['قبلاً به شکارچی‌ها کمک می‌کرده و امروز به خاطر روحیه‌ی شادش محبوب است. آدم‌ها را دوست دارد، با تشویق زود یاد می‌گیرد و معمولاً همدم خوبی برای خانواده است.'], herd: ['سگ گله بوده و عادت دارد حواسش به همه‌چیز باشد. باهوش است و اگر کاری نداشته باشد، حوصله‌اش سر می‌رود. بازی فکری و آموزش منظم را دوست دارد.'], guard: ['برای نگهبانی و کارهای سنگین پرورش یافته و به خانواده‌اش وفادار است. باید از کوچکی با آدم‌ها آشنا شود. وقتی کنار بچه‌هاست، یک بزرگ‌تر باید مراقب باشد.'], spitz: ['این نژاد برای زندگی و کار در هوای سرد ساخته شده است. مستقل است و گاهی پرسروصدا. باید مرتب آموزش ببیند و حیاطش امن باشد.'], friend: ['امروز بیشتر همدم خانه است و دوست دارد کنار آدم‌هایش باشد. اگر از کوچکی با بچه‌ها و حیوان‌های دیگر آشنا شود، راحت‌تر با آن‌ها کنار می‌آید.'] },
    living: { "apartment": 'اگر هر روز پیاده‌روی کند، در آپارتمان هم راحت است.', "adaptable": 'در آپارتمان یا خانه زندگی می‌کند، به شرطی که تحرک کافی داشته باشد.', "house": 'خانه‌ی بزرگ با حیاط حصاردار برایش مناسب‌تر است.', "rural": 'به فضای باز و بزرگ نیاز دارد و آپارتمان کوچک مناسبش نیست.' } as Record<string, string>,
    weather: { "cold-sensitive": 'سرمایی است و باید جای خواب گرمی داشته باشد.', "heat-sensitive": 'گرما اذیتش می‌کند؛ سایه و آب فراهم کنید و ساعت خنک بیرونش ببرید.', "cold-loving": 'هوای خنک را دوست دارد و تابستان باید مراقبش باشید.' } as Record<string, string>,
    size: { "Toy": 'توله‌اش باید چند بار در روز و هر بار کم غذا بخورد.', "Small": 'غذای نژاد کوچک با دانه‌ی ریز برایش مناسب است.', "Medium": 'یک غذای کامل، متناسب با سن و تحرکش، کافی است.', "Large": 'در توله‌گی باید غذای نژاد بزرگ بخورد تا رشدش متعادل باشد.', "Giant": 'در توله‌گی باید غذای نژاد بزرگ بخورد؛ در بزرگسالی هم پرخور است.' } as Record<string, string>,
    energy: { "low": 'پیاده‌روی آرام و کمی بازی برایش کافی است.', "moderate": 'هر روز باید پیاده‌روی و بازی کند.', "high": 'هر روز به پیاده‌روی طولانی و بازی نیاز دارد.', "very-high": 'پرتحرک است و باید روزی چند بار فعالیت و بازی فکری داشته باشد.' } as Record<string, string>,
    groom: { "low": 'هفته‌ای یک بار برس کشیدن کافی است.', "moderate": 'هفته‌ای چند بار موهایش را برس بزنید.', "high": 'تقریباً هر روز باید موهایش را برس بزنید و گاهی آرایشگاه ببرید.' } as Record<string, string>,
  },
}

function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="mt-4">
      <p className="mb-1 text-xs font-semibold text-mist-600">{label}</p>
      <div className="flex gap-1.5" role="img" aria-label={`${label}: ${value}/${max}`}>
        {Array.from({ length: max }, (_, i) => (
          <motion.span key={i} className={`h-2.5 flex-1 rounded-full ${i < value ? 'bg-amber-500' : 'bg-amber-500/15'}`}
            initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.15 }} />
        ))}
      </div>
    </div>
  )
}

export function BreedCare({ breed }: { breed: Breed }) {
  const { lang } = useLang()
  const x = TEXT[lang]
  const s = breed.slug
  if (breed.wild) return <p className="mt-10 rounded-3xl border-2 border-dashed border-amber-500 bg-amber-400/10 p-6 text-lg font-semibold">{x.wild}</p>
  const cards = [
    { title: x.story, Icon: BookOpen, tone: 'from-amber-100', wide: true, lines: [lang === 'fa' ? `${breedName(breed, 'fa')} از ${breed.fa.origin} می‌آید و بیشتر او را با این ویژگی‌ها می‌شناسند: ${breed.fa.temperament.join('، ')}.` : `The ${breedName(breed, 'en')} comes from ${breed.en.origin} and is known for being ${breed.en.temperament.join(', ').toLowerCase()}.`, ...x.groups[groupOf(breed)]] },
    { title: x.home, Icon: Home, tone: 'from-sky-100', lines: [x.living[breed.living], x.weather[breed.weather]] },
    { title: x.food, Icon: Utensils, tone: 'from-orange-100', lines: [x.size[breed.size], x.meals, has(PLUMP, s) && x.plump, has(DEEP, s) && x.deep] },
    { title: x.move, Icon: Footprints, tone: 'from-emerald-100', lines: [x.energy[breed.energy]], meter: { label: x.energyL, value: ['low', 'moderate', 'high', 'very-high'].indexOf(breed.energy) + 1, max: 4 } },
    { title: x.coat, Icon: Scissors, tone: 'from-violet-100', lines: [x.groom[breed.grooming]], meter: { label: x.coatL, value: ['low', 'moderate', 'high'].indexOf(breed.grooming) + 1, max: 3 } },
    { title: x.buy, Icon: HeartHandshake, tone: 'from-rose-100', wide: true, lines: [has(FLAT, s) && x.flat, has(BACK, s) && x.back, x.always] },
  ]
  return (
    <MotionConfig reducedMotion="user">
      <section className="mt-12">
        <h2 className="flex items-center gap-3 font-display text-2xl font-bold sm:text-3xl">
          <motion.span className="text-amber-500" animate={{ rotate: [-12, 12, -12], y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}>
            <PawPrint className="h-8 w-8" aria-hidden />
          </motion.span>
          {x.title}
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map(({ title, Icon, tone, wide, lines, meter }, i) => (
            <motion.div key={title} className={`group relative overflow-hidden rounded-3xl border border-black/5 bg-gradient-to-br ${tone} to-white p-6 shadow-sm ${wide ? 'md:col-span-2' : ''}`}
              initial={{ opacity: 0, y: 40, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }}
              transition={{ type: 'spring', bounce: 0.35, delay: (i % 2) * 0.12 }} whileHover={{ y: -6 }}>
              <Icon aria-hidden className="absolute -bottom-5 -end-5 h-28 w-28 opacity-[0.07] transition duration-500 group-hover:-rotate-12 group-hover:scale-125" />
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-amber-600 shadow transition group-hover:rotate-12 group-hover:scale-110"><Icon className="h-5 w-5" /></span>
                <h3 className="font-display text-lg font-bold">{title}</h3>
              </div>
              <p className="relative mt-4 leading-8 text-ink-700">{lines.filter(Boolean).join(' ')}</p>
              {meter && <Meter {...meter} />}
            </motion.div>
          ))}
        </div>
        <p className="mt-4 text-sm text-mist-600">{x.note}</p>
      </section>
    </MotionConfig>
  )
}
