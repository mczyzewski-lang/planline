import type { SVGProps } from 'react'
import { t } from './i18n'
import type { Settings, Task } from './store'

/** Ikony zadań: minimalistyczne, jednokolorowe. Dobierane po słowach w tytule albo wybrane ręcznie. */
export interface TaskIconDef {
  id: string
  label: string
  /** słowa bez polskich znaków; gwiazdka na końcu = dowolna końcówka */
  words: string[]
  body: string
}

export const TASK_ICONS: TaskIconDef[] = [
  { id: 'gym', label: t('Siłownia'), words: ['gym', 'silownia', 'silowni', 'silownie', 'silka', 'trening*', 'crossfit', 'fitness', 'cwiczen*'], body: '<path d="M6.5 6.500v11M17.5 6.500v11M3.5 9v6M20.5 9v6M6.5 12h11"/>' },
  { id: 'run', label: t('Bieganie'), words: ['bieg*', 'jogging', 'run', 'przebiezka'], body: '<path d="M3 13.75c0-2 .5-4.5 1.5-6.5l3 1.5 2-1.5 3 4 5.5 1.5c1.8.5 3 1.3 3 2.8v1.2H3z"/><path d="M3 13.75h18"/>' },
  { id: 'bike', label: t('Rower'), words: ['rower*', 'bike', 'kolarz*'], body: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l3.5-7h5.500l3 7M9.5 9l3 7 2.5-7M8 9h2.500M14 6.500h2.5"/>' },
  { id: 'swim', label: t('Pływanie'), words: ['basen*', 'plywa*', 'swim', 'plywalni*'], body: '<circle cx="16.5" cy="7" r="1.8"/><path d="M6 12.500l4.5-3.5 4 3M3 17c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4.5 0 3 1.5 4.5 0"/>' },
  { id: 'yoga', label: t('Joga'), words: ['joga', 'jogi', 'joge', 'yoga', 'medytac*', 'stretching', 'rozciag*', 'pilates'], body: '<circle cx="12" cy="5" r="2"/><path d="M12 8.500v5M6 11.500l6-1.5 6 1.500M7 19l5-5.5 5 5.500M5 19h14"/>' },
  { id: 'sauna', label: t('Sauna'), words: ['sauna', 'sauny', 'saune', 'saunie', 'saunowa*', 'spa', 'jacuzzi', 'morsowa*'], body: '<path d="M8 3.5c1.2 1.300-1.200 2.700 0 4M12 3.5c1.2 1.300-1.200 2.700 0 4M16 3.5c1.2 1.300-1.200 2.700 0 4M5 11.500h14l-1.500 8.500h-11zM8.500 11.500v-1M15.500 11.500v-1"/>' },
  { id: 'ball', label: t('Sport'), words: ['pilka', 'pilke', 'pilki', 'mecz*', 'tenis*', 'squash', 'koszykow*', 'siatkow*', 'padel'], body: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.500v17M3.5 12h17M6 6c2 1.8 3 3.8 3 6s-1 4.2-3 6M18 6c-2 1.8-3 3.8-3 6s1 4.2 3 6"/>' },
  { id: 'dog', label: t('Pies'), words: ['pies', 'psa', 'psem', 'spacer*', 'weterynarz*', 'kot', 'kota'], body: '<circle cx="7.5" cy="9.5" r="1.6"/><circle cx="12" cy="7" r="1.6"/><circle cx="16.5" cy="9.5" r="1.6"/><path d="M12 12c-2.5 0-4.5 2-4.5 4 0 1.5 1.2 2.3 2.5 2 1.3-.300 2.7-.300 4 0 1.3.300 2.5-.500 2.5-2 0-2-2-4-4.5-4z"/>' },
  { id: 'shop', label: t('Zakupy'), words: ['zakupy', 'zakupow', 'sklep*', 'biedronk*', 'lidl*', 'market*', 'shopping', 'kupic', 'kup', 'zamowic', 'zamow'], body: '<path d="M3 4h2.500l2.2 10.500h10l1.8-7.500H6.4"/><circle cx="9" cy="18.5" r="1.3"/><circle cx="16.5" cy="18.5" r="1.3"/>' },
  { id: 'food', label: t('Posiłek'), words: ['obiad*', 'kolacj*', 'sniadani*', 'gotow*', 'lunch*', 'jedzenie', 'restauracj*', 'ugotowac'], body: '<path d="M6 3v5a3 3 0 0 0 6 0V3M9 3v18M17 21V3c-2 1.5-3 4-3 7v3h3"/>' },
  { id: 'coffee', label: t('Kawa'), words: ['kawa', 'kawe', 'kawy', 'coffee', 'herbat*'], body: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.500h1.500a2.5 2.5 0 0 1 0 5H17M8 3.500V6M12 3.500V6"/>' },
  { id: 'water', label: t('Woda'), words: ['woda', 'wode', 'wody', 'nawodni*'], body: '<path d="M12 3.500c3.5 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2-6 5.5-10z"/>' },
  { id: 'phone', label: t('Telefon'), words: ['zadzwon*', 'telefon*', 'call', 'oddzwon*', 'dzwon*', 'rozmowa', 'rozmowe'], body: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.500h2"/>' },
  { id: 'mail', label: t('E-mail'), words: ['mail*', 'email*', 'odpisz*', 'odpisac', 'wyslij', 'wyslac', 'newsletter*'], body: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7.500l8.5 6 8.5-6"/>' },
  { id: 'doctor', label: t('Lekarz'), words: ['lekarz*', 'doktor*', 'wizyta', 'wizyte', 'przychodni*', 'badani*', 'fizjo*', 'szczepieni*'], body: '<path d="M9.5 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z"/>' },
  { id: 'tooth', label: t('Dentysta'), words: ['dentyst*', 'stomatolog*', 'ortodont*', 'zab', 'zeby', 'zebow', 'higienizacj*', 'aparat'], body: '<path d="M7.5 3.5c1.6 0 2.600 1 4.500 1s2.900-1 4.500-1c2.400 0 4 2 4 4.500 0 2-.800 3.600-1.500 5.500-.800 2.100-1 6.500-2.800 6.500-1.700 0-1.500-5-4.200-5s-2.500 5-4.200 5c-1.800 0-2-4.400-2.800-6.500C4.300 11.600 3.500 10 3.500 8c0-2.500 1.600-4.500 4-4.500z"/>' },
  { id: 'pills', label: t('Leki'), words: ['leki', 'lekarstw*', 'tabletk*', 'aptek*', 'witamin*', 'suplement*'], body: '<path d="M13.5 3.900a4.7 4.7 0 0 1 6.6 6.600l-9.6 9.600a4.7 4.7 0 0 1-6.6-6.600zM8.7 8.700l6.6 6.6"/>' },
  { id: 'car', label: t('Samochód'), words: ['auto', 'auta', 'autem', 'samochod*', 'mechanik*', 'przeglad*', 'tankow*', 'zatankow*', 'myjni*', 'opony'], body: '<path d="M3.5 16v-3.500L6 7h12l2.5 5.500V16M3.5 12.500h17M9.5 16h5"/><circle cx="7" cy="16.5" r="1.8"/><circle cx="17" cy="16.5" r="1.8"/>' },
  { id: 'trip', label: t('Wyjazd'), words: ['lot', 'loty', 'samolot*', 'lotnisk*', 'podroz*', 'wyjazd*', 'urlop*', 'wakacj*', 'pakowa*', 'spakowac', 'walizk*', 'hotel*'], body: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a1.5 1.5 0 0 1 1.5-1.500h3A1.5 1.5 0 0 1 15 6v2M4 13h16"/>' },
  { id: 'home', label: t('Dom'), words: ['dom', 'domu', 'remont*', 'mieszkani*', 'naprawic', 'naprawa', 'hydraulik*', 'elektryk*'], body: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>' },
  { id: 'clean', label: t('Sprzątanie'), words: ['sprzat*', 'posprzat*', 'odkurz*', 'porzadk*', 'umyc', 'mycie', 'okna'], body: '<path d="M12 4l1.5 4.500L18 10l-4.5 1.500L12 16l-1.5-4.500L6 10l4.5-1.500zM18.5 15.500l.700 2 2 .700-2 .700-.700 2-.700-2-2-.700 2-.700z"/>' },
  { id: 'laundry', label: t('Pranie'), words: ['pranie', 'prania', 'wyprac', 'prasow*', 'pralni*'], body: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6.500h.010M11 6.500h.010"/>' },
  { id: 'plant', label: t('Rośliny'), words: ['podlac', 'podlej', 'kwiat*', 'roslin*', 'ogrod*', 'dzialk*'], body: '<path d="M12 20v-8M12 12c0-3-2-5-6-5 0 3 2 5 6 5zM12 14.500c0-2.5 2-4.5 6-4.5 0 2.5-2 4.5-6 4.500z"/>' },
  { id: 'read', label: t('Czytanie'), words: ['czyta*', 'ksiazk*', 'przeczyt*', 'lektur*', 'book'], body: '<path d="M12 6.500C10 5 7 4.5 4 5v13c3-.500 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.500-6 0-8 1.500zM12 6.500v13"/>' },
  { id: 'study', label: t('Nauka'), words: ['nauka', 'nauke', 'nauki', 'kurs*', 'angielski*', 'lekcj*', 'szkoleni*', 'egzamin*', 'uczyc', 'studia'], body: '<path d="M2.5 9.500L12 5l9.5 4.500L12 14zM6.5 11.500V16c1.5 1.5 3.5 2 5.5 2s4-.500 5.5-2v-4.500M21.5 9.500v5"/>' },
  { id: 'pay', label: t('Płatność'), words: ['zaplac*', 'rachun*', 'faktur*', 'przelew*', 'oplac*', 'podat*', 'zus', 'pit', 'vat', 'bank', 'banku', 'rata', 'rate', 'czynsz'], body: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.500h3"/>' },
  { id: 'gift', label: t('Prezent'), words: ['prezent*', 'urodzin*', 'imienin*', 'gift', 'rocznic*'], body: '<rect x="4" y="9" width="16" height="4" rx="1"/><path d="M5.5 13v7h13v-7M12 9v11M12 9c-1.5-3-5-3.5-5-1.500S10 9 12 9zM12 9c1.5-3 5-3.5 5-1.500S14 9 12 9z"/>' },
  { id: 'hair', label: t('Fryzjer'), words: ['fryzjer*', 'barber*', 'strzyz*', 'kosmetyczk*', 'manicure', 'paznokcie'], body: '<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.5 8.500L20 18M8.5 15.500L20 6"/>' },
  { id: 'sleep', label: t('Sen'), words: ['sen', 'spac', 'drzemk*', 'wyspac'], body: '<path d="M20 14.500A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.500z"/>' },
  { id: 'music', label: t('Muzyka'), words: ['muzyk*', 'gitar*', 'pianin*', 'koncert*', 'proba', 'spiew*'], body: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
  { id: 'movie', label: t('Film'), words: ['film*', 'kino', 'kina', 'serial*', 'netflix', 'teatr*'], body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.500v5l4.5-2.500z"/>' },
  { id: 'write', label: t('Pisanie'), words: ['napisz', 'napisac', 'artykul*', 'post', 'posta', 'blog*', 'tekst*', 'raport*', 'notatk*', 'oferta', 'oferte'], body: '<path d="M4 20l1-4.500L16 4.5 19.5 8 8.5 19zM14 6.500l3.5 3.5"/>' },
  { id: 'code', label: t('Kod'), words: ['kod', 'kodu', 'deploy*', 'bug*', 'programow*', 'wdrozeni*', 'commit*'], body: '<path d="M8.5 8l-4 4 4 4M15.5 8l4 4-4 4M13.5 5.500l-3 13"/>' },
  { id: 'slides', label: t('Prezentacja'), words: ['prezentacj*', 'webinar*', 'wystapieni*', 'pitch', 'demo'], body: '<rect x="3" y="4.5" width="18" height="11" rx="1.5"/><path d="M12 15.500v4M8.5 19.500h7"/>' },
]

const BY_ID = new Map(TASK_ICONS.map((i) => [i.id, i]))
export const taskIconById = (id: string | undefined | null) => (id ? (BY_ID.get(id) ?? null) : null)

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

const EXACT = new Map<string, TaskIconDef>()
const PREFIX: [string, TaskIconDef][] = []
for (const icon of TASK_ICONS)
  for (const w of icon.words) {
    if (w.endsWith('*')) PREFIX.push([w.slice(0, -1), icon])
    else EXACT.set(w, icon)
  }

/** Ikona pasująca do tytułu zadania (pierwsze rozpoznane słowo). */
const GENERIC = new Set(['doctor'])

export function matchTaskIcon(title: string): TaskIconDef | null {
  let fallback: TaskIconDef | null = null
  for (const word of plain(title).split(/[^a-z0-9]+/)) {
    if (word.length < 3) continue
    const hit = EXACT.get(word) ?? PREFIX.find(([p]) => word.startsWith(p))?.[1]
    if (!hit) continue
    // "Wizyta u dentysty": ogólne słowo nie zabiera ikony konkretniejszemu, które stoi dalej.
    if (!GENERIC.has(hit.id)) return hit
    fallback ??= hit
  }
  return fallback
}

/**
 * Ikona, którą pokazujemy przy zadaniu: wybrana ręcznie, a bez wyboru - dobrana po tytule,
 * o ile użytkownik zgodził się na ikony. Spotkania mają w tym miejscu własną ikonę.
 */
export function taskIconOf(task: Pick<Task, 'title' | 'icon' | 'kind'>, settings: Pick<Settings, 'taskIcons'>): TaskIconDef | null {
  if (task.kind === 'meet' || task.icon === 'none') return null
  if (task.icon) return taskIconById(task.icon)
  return settings.taskIcons ? matchTaskIcon(task.title) : null
}

export function TaskIcon({ icon, size = 18, ...p }: { icon: TaskIconDef; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  )
}

/** Pytanie zadawane raz, przy pierwszym zadaniu z rozpoznaną ikoną. */
let ask: TaskIconDef | null = null
const watchers = new Set<() => void>()
export const subscribeIconAsk = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}
export const getIconAsk = () => ask
export const setIconAsk = (next: TaskIconDef | null) => {
  ask = next
  watchers.forEach((w) => w())
}
/** Po dodaniu zadania: jeśli jeszcze nie pytaliśmy, a tytuł ma swoją ikonę - pytamy. */
export function maybeAskIcons(task: Pick<Task, 'title' | 'kind'>, settings: Pick<Settings, 'taskIcons'>) {
  if (settings.taskIcons !== undefined || task.kind === 'meet') return
  const icon = matchTaskIcon(task.title)
  if (icon) setIconAsk(icon)
}
