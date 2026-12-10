/**
 * Scenariusz filmu /vsl: pięć scen, każda z początkiem na wspólnej ścieżce lektora
 * (public/vsl-media/north-star-v3.mp3) i napisami z czasem liczonym od początku sceny.
 */
export type ShotId =
  | 'list40'
  | 'stuck'
  | 'notDiscipline'
  | 'wrong'
  | 'minute'
  | 'firms'
  | 'revenue'
  | 'much'
  | 'little'
  | 'pick'
  | 'trapTitle'
  | 'hardStart'
  | 'hardStop'
  | 'tick15'
  | 'zero'
  | 'collapse'
  | 'different'
  | 'oneGoal'
  | 'three'
  | 'day'
  | 'week'
  | 'rest'
  | 'outro'

export interface Scene {
  id: 'hook' | 'me' | 'trap' | 'method' | 'cta'
  /** początek sceny na ścieżce dźwiękowej, w sekundach */
  at: number
  /** napisy: [sekunda od początku sceny, tekst, ujęcie pokazywane w tym czasie] */
  lines: [number, string, ShotId][]
}

export const DURATION = 80.85
const FREE_DURATION = DURATION

export const SCENES: Scene[] = [
  {
    id: 'hook',
    at: 0,
    lines: [
      [0, 'Masz czterdzieści zadań na liście,', 'list40'],
      [2.2, 'a cel od miesięcy stoi w miejscu?', 'stuck'],
      [4.56, 'To nie jest brak dyscypliny.', 'notDiscipline'],
      [6.48, 'Robisz złe zadania.', 'wrong'],
      [8.32, 'Pokażę Ci, jak to naprawić w minutę.', 'minute'],
    ],
  },
  {
    id: 'me',
    at: 11.15,
    lines: [
      [0, 'Zbudowałem Pravną.', 'firms'],
      [1.68, 'Otworzyłem nowy etap Risify.', 'firms'],
      [4.24, 'Buduję Budaro.', 'firms'],
      [5.76, 'Dziś te firmy generują ponad 35 milionów przychodu rocznie.', 'revenue'],
      [10.32, 'I nie dlatego, że robię dużo.', 'much'],
      [12.4, 'Dlatego, że robię mało.', 'little'],
      [14.48, 'Produktywność to nie zrobienie wszystkiego.', 'pick'],
      [17.36, 'To wybranie tego, co naprawdę trzeba zrobić.', 'pick'],
    ],
  },
  {
    id: 'trap',
    at: 32.15,
    lines: [
      [0, 'I tu jest pułapka.', 'trapTitle'],
      [1.84, 'To, co najbardziej przybliża do celu, najtrudniej zacząć.', 'hardStart'],
      [5.76, 'To, co najmniej, najtrudniej skończyć.', 'hardStop'],
      [8.64, 'Dlatego odhaczasz piętnaście rzeczy dziennie', 'tick15'],
      [11.2, 'i stoisz w miejscu.', 'zero'],
      [12.92, 'Długa lista zawsze przegra.', 'collapse'],
    ],
  },
  {
    id: 'method',
    at: 47.9,
    lines: [
      [0, 'Dlatego planuję inaczej.', 'different'],
      [2, 'Jeden cel.', 'oneGoal'],
      [3.04, 'Najwyżej trzy zadania w tygodniu, które do niego prowadzą.', 'three'],
      [6.72, 'Oznaczam je gwiazdką.', 'three'],
      [8.4, 'Dzień zaczynam od gwiazdki.', 'day'],
      [10.4, 'Zrobiłem tylko je?', 'week'],
      [11.92, 'Tydzień był dobry.', 'week'],
      [13.2, 'Reszta może poczekać.', 'rest'],
    ],
  },
  {
    id: 'cta',
    at: 63.15,
    lines: [
      [0, 'Pod filmem są trzy pytania.', 'outro'],
      [2.24, 'Co chcesz osiągnąć.', 'outro'],
      [3.84, 'Po czym poznasz, że się udało.', 'outro'],
      [6, 'I do kiedy.', 'outro'],
      [7.28, 'To zajmie minutę.', 'outro'],
      [8.64, 'Bez konta, bez karty.', 'outro'],
      [10.48, 'Klikasz i widzisz swoją drogę do celu, tydzień po tygodniu.', 'outro'],
      [14.64, 'Odpowiedz teraz, zanim wrócisz do listy.', 'outro'],
    ],
  },
]

const FREE = SCENES

/** Od ostatniej sceny przy filmie widać przycisk do formularza. */
export const CTA_FROM = SCENES[4].at

/** Wersja z ofertą (/metoda): te same cztery sceny, inne zakończenie — od metody do narzędzia i zegara. */
export const OFFER_AUDIO = '/vsl-media/north-star-offer.mp3'
export const OFFER_DURATION = 104.6
/** Sekunda ostatniej sceny, w której lektor ogłasza ofertę — od niej liczy się zegar. */
export const OFFER_CLOCK_AT = 34.24
export const OFFER_SCENES: Scene[] = [
  ...SCENES.slice(0, 4),
  {
    id: 'cta',
    at: 63.15,
    lines: [
      [0, 'Tę metodę nazywam Gwiazdą Północną.', 'outro'],
      [3.04, 'Patrzysz na jeden punkt i wybierasz tylko to, co do niego prowadzi.', 'outro'],
      [7.68, 'Ale sama metoda nie wystarczy.', 'outro'],
      [10, 'Potrzebujesz dwóch rzeczy.', 'outro'],
      [11.92, 'Systemu, który codziennie pokazuje, co jest ważne.', 'outro'],
      [15.44, 'I ludzi, przy których głupio odpuścić.', 'outro'],
      [18.24, 'Dlatego Planline to system i społeczność doersów.', 'outro'],
      [22.16, 'Cel masz zawsze na górze.', 'outro'],
      [24.16, 'Gwiazdki pokazują, co zrobić dziś.', 'outro'],
      [26.8, 'A społeczność pilnuje, żeby to było zrobione.', 'outro'],
      [30.24, 'Znasz już metodę.', 'outro'],
      [31.52, 'Nie chcę, żeby skończyło się na obejrzeniu filmu.', 'outro'],
      [34.24, 'Dlatego przez dziesięć minut roczny dostęp kosztuje połowę ceny.', 'outro'],
      [38.56, 'Zegar jest pod filmem.', 'outro'],
      [40.32, 'I już ruszył.', 'outro'],
    ],
  },
]

/** Scena, czas od jej początku, bieżący napis (z początkiem i końcem) oraz ujęcie z czasem od jego początku. */
export function at(time: number, SCENES: Scene[] = FREE, DURATION: number = FREE_DURATION) {
  let index = 0
  for (let i = 0; i < SCENES.length; i++) if (time >= SCENES[i].at) index = i
  const scene = SCENES[index]
  const local = time - scene.at
  let n = 0
  for (let i = 0; i < scene.lines.length; i++) if (local >= scene.lines[i][0]) n = i
  const [from, line, shot] = scene.lines[n]
  const to = scene.lines[n + 1]?.[0] ?? (SCENES[index + 1]?.at ?? DURATION) - scene.at
  // ujęcie może obejmować kilka napisów z rzędu — liczymy czas od pierwszego z nich
  let first = n
  while (first > 0 && scene.lines[first - 1][2] === shot) first--
  return { scene, index, local, line, from, to, shot, shotTime: local - scene.lines[first][0] }
}

/** Trzy rodzaje produktywności i cztery parametry każdego z nich (wartości poglądowe, 0–1). */
export const TYPES = [
  {
    key: 'strategic',
    name: 'Strategiczna',
    what: 'Lejek, kampanie, sprzedaż, mechanizmy wzrostu.',
    bars: [0.95, 0.45, 0.85, 0.3],
  },
  {
    key: 'useful',
    name: 'Użyteczna',
    what: 'Porządki, automatyzacje, ulepszanie własnego systemu.',
    bars: [0.5, 0.8, 0.25, 0.75],
  },
  {
    key: 'stimulating',
    name: 'Stymulująca',
    what: 'Nowe funkcje, eksperymenty, testowanie narzędzi bez celu.',
    bars: [0.2, 0.95, 0.1, 0.95],
  },
] as const

export const PARAMS = ['Wartość dla North Star', 'Natychmiastowa satysfakcja', 'Trudność rozpoczęcia', 'Trudność oderwania się'] as const
