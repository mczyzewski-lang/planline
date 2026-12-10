/**
 * Scenariusz filmu /vsl: pięć scen, każda z początkiem na wspólnej ścieżce lektora
 * (public/vsl-media/north-star-v2.mp3) i napisami z czasem liczonym od początku sceny.
 */
export interface Scene {
  id: 'hook' | 'me' | 'trap' | 'method' | 'cta'
  /** początek sceny na ścieżce dźwiękowej, w sekundach */
  at: number
  /** napisy: [sekunda od początku sceny, tekst] */
  lines: [number, string][]
}

export const DURATION = 76.3

export const SCENES: Scene[] = [
  {
    id: 'hook',
    at: 0,
    lines: [
      [0, 'Masz czterdzieści zadań na liście,'],
      [2.2, 'a cel od miesięcy stoi w miejscu?'],
      [4.56, 'To nie jest brak dyscypliny.'],
      [6.48, 'Robisz złe zadania.'],
      [8.32, 'Pokażę Ci, jak to naprawić w minutę.'],
    ],
  },
  {
    id: 'me',
    at: 11.15,
    lines: [
      [0, 'Zbudowałem Pravną.'],
      [1.68, 'Rozwijam Risify i Budaro.'],
      [4.4, 'I sam łapałem się na tym, że zamiast układać sprzedaż,'],
      [8.08, 'dopieszczałem animacje.'],
      [9.76, 'Bo to było przyjemniejsze.'],
    ],
  },
  {
    id: 'trap',
    at: 23,
    lines: [
      [0, 'I tu jest pułapka.'],
      [1.84, 'To, co najbardziej przybliża do celu, najtrudniej zacząć.'],
      [5.76, 'To, co najmniej, najtrudniej skończyć.'],
      [8.64, 'Dlatego odhaczasz piętnaście rzeczy dziennie i stoisz w miejscu.'],
      [12.64, 'A uwaga na jednym ekranie trzyma się średnio 47 sekund.'],
      [17.52, 'Długa lista zawsze przegra.'],
    ],
  },
  {
    id: 'method',
    at: 43.35,
    lines: [
      [0, 'Dlatego planuję inaczej.'],
      [2, 'Jeden cel.'],
      [3.04, 'Najwyżej trzy zadania w tygodniu, które do niego prowadzą.'],
      [6.72, 'Oznaczam je gwiazdką.'],
      [8.4, 'Dzień zaczynam od gwiazdki.'],
      [10.4, 'Zrobiłem tylko je?'],
      [11.92, 'Tydzień był dobry.'],
      [13.2, 'Reszta może poczekać.'],
    ],
  },
  {
    id: 'cta',
    at: 58.6,
    lines: [
      [0, 'Pod filmem są trzy pytania.'],
      [2.24, 'Co chcesz osiągnąć.'],
      [3.84, 'Po czym poznasz, że się udało.'],
      [6, 'I do kiedy.'],
      [7.28, 'To zajmie minutę.'],
      [8.64, 'Bez konta, bez karty.'],
      [10.48, 'Klikasz i widzisz swoją drogę do celu, tydzień po tygodniu.'],
      [14.64, 'Odpowiedz teraz, zanim wrócisz do listy.'],
    ],
  },
]

/** Od tej sekundy film mówi już o rozwiązaniu, więc przy odtwarzaczu pojawia się przycisk do formularza. */
export const CTA_FROM = SCENES[3].at

/** Scena, jej numer, czas od jej początku oraz bieżący napis z jego początkiem i końcem (w czasie sceny). */
export function at(time: number) {
  let index = 0
  for (let i = 0; i < SCENES.length; i++) if (time >= SCENES[i].at) index = i
  const scene = SCENES[index]
  const local = time - scene.at
  let n = 0
  for (let i = 0; i < scene.lines.length; i++) if (local >= scene.lines[i][0]) n = i
  const [from, line] = scene.lines[n]
  const to = scene.lines[n + 1]?.[0] ?? (SCENES[index + 1]?.at ?? DURATION) - scene.at
  return { scene, index, local, line, from, to }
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
