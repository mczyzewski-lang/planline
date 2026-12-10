/** Film na /doers: lektor (59 s) rozpisany na linie napisów i ujęcia. Czasy słów pochodzą z nagrania. */
export type ShotId = 'pile' | 'seven' | 'count' | 'you' | 'list' | 'wait' | 'rule' | 'three' | 'math' | 'app' | 'miss' | 'price' | 'why' | 'cta'
export const FILM_SRC = '/doers-media/doers-vsl.mp3'
export const FILM_LENGTH = 59.44
/** [ujęcie, słowa: tekst i sekunda, w której pada] */
export const LINES: [ShotId, [string, number][]][] = [
  [
    'pile',
    [
      ['Masz', 0.0],
      ['listę', 0.32],
      ['rzeczy,', 0.72],
      ['które', 1.12],
      ['odkładasz', 1.44],
      ['od', 1.92],
      ['tygodni?', 2.08],
    ],
  ],
  [
    'seven',
    [
      ['Daj', 3.2],
      ['mi', 3.44],
      ['siedem', 3.6],
      ['dni.', 4.08],
    ],
  ],
  [
    'count',
    [
      ['Zrobisz', 4.72],
      ['z', 5.16],
      ['niej', 5.32],
      ['dwadzieścia', 5.52],
      ['jeden.', 6.16],
    ],
  ],
  [
    'you',
    [
      ['Problem', 6.88],
      ['nie', 7.28],
      ['jest', 7.44],
      ['w', 7.68],
      ['Tobie.', 7.76],
    ],
  ],
  [
    'list',
    [
      ['Problem', 8.48],
      ['jest', 8.88],
      ['w', 9.04],
      ['liście.', 9.12],
    ],
  ],
  [
    'list',
    [
      ['Masz', 9.92],
      ['na', 10.16],
      ['niej', 10.32],
      ['czterdzieści', 10.48],
      ['pozycji,', 11.12],
    ],
  ],
  [
    'list',
    [
      ['więc', 11.76],
      ['robisz', 12.08],
      ['te', 12.44],
      ['najłatwiejsze.', 12.52],
    ],
  ],
  [
    'wait',
    [
      ['A', 13.6],
      ['ważne', 13.76],
      ['czekają.', 14.16],
    ],
  ],
  [
    'rule',
    [
      ['Dlatego', 15.04],
      ['w', 15.52],
      ['wyzwaniu', 15.64],
      ['DOERS', 16.16],
      ['zasada', 16.8],
      ['jest', 17.32],
      ['jedna.', 17.52],
    ],
  ],
  [
    'three',
    [
      ['Każdego', 18.24],
      ['dnia', 18.72],
      ['wpisujesz', 19.12],
      ['tylko', 19.76],
      ['trzy', 20.16],
      ['zadania.', 20.48],
    ],
  ],
  [
    'three',
    [
      ['Te,', 21.28],
      ['które', 21.68],
      ['naprawdę', 22.04],
      ['coś', 22.56],
      ['zmienią.', 22.8],
    ],
  ],
  [
    'three',
    [
      ['I', 23.52],
      ['je', 23.64],
      ['odhaczasz.', 23.76],
    ],
  ],
  [
    'math',
    [
      ['Trzy', 24.72],
      ['dziennie.', 24.96],
    ],
  ],
  [
    'math',
    [
      ['Siedem', 25.84],
      ['dni.', 26.24],
    ],
  ],
  [
    'math',
    [
      ['Dwadzieścia', 26.8],
      ['jeden', 27.52],
      ['ważnych', 27.92],
      ['rzeczy.', 28.36],
    ],
  ],
  [
    'math',
    [
      ['Nie', 29.04],
      ['zaplanowanych.', 29.2],
    ],
  ],
  ['math', [['Zrobionych.', 30.4]]],
  [
    'app',
    [
      ['Planline', 31.44],
      ['pilnuje', 32.04],
      ['reszty.', 32.52],
    ],
  ],
  [
    'app',
    [
      ['Pokazuje,', 33.12],
      ['który', 33.787],
      ['to', 34.08],
      ['dzień,', 34.213],
      ['ile', 34.72],
      ['masz', 35.04],
      ['już', 35.2],
      ['za', 35.36],
      ['sobą', 35.52],
      ['i', 36.08],
      ['co', 36.32],
      ['zostało', 36.48],
      ['na', 36.96],
      ['dziś.', 37.12],
    ],
  ],
  [
    'miss',
    [
      ['Opuścisz', 37.76],
      ['dzień?', 38.28],
    ],
  ],
  [
    'miss',
    [
      ['Nic', 38.88],
      ['nie', 39.08],
      ['tracisz.', 39.2],
    ],
  ],
  [
    'miss',
    [
      ['Wracasz', 39.92],
      ['i', 40.64],
      ['robisz', 40.8],
      ['dalej.', 41.04],
    ],
  ],
  [
    'price',
    [
      ['Ile', 41.76],
      ['to', 41.96],
      ['kosztuje?', 42.08],
    ],
  ],
  ['price', [['Zero.', 43.04]]],
  [
    'price',
    [
      ['Bez', 43.68],
      ['karty.', 44.0],
    ],
  ],
  [
    'price',
    [
      ['Bez', 44.64],
      ['zakładania', 44.88],
      ['konta.', 45.44],
    ],
  ],
  [
    'why',
    [
      ['Dlaczego', 46.24],
      ['za', 46.68],
      ['darmo?', 46.8],
    ],
  ],
  [
    'why',
    [
      ['Bo', 47.52],
      ['jeśli', 47.68],
      ['w', 47.92],
      ['tydzień', 48.08],
      ['zrobisz', 48.4],
      ['więcej', 48.8],
      ['niż', 49.2],
      ['przez', 49.4],
      ['ostatni', 49.6],
      ['miesiąc,', 50.04],
    ],
  ],
  [
    'why',
    [
      ['zostaniesz', 50.72],
      ['z', 51.24],
      ['nami', 51.36],
      ['na', 51.56],
      ['dłużej.', 51.68],
    ],
  ],
  [
    'cta',
    [
      ['Wpisz', 52.48],
      ['poniżej', 52.88],
      ['swoje', 53.28],
      ['pierwsze', 53.64],
      ['trzy', 54.16],
      ['zadania.', 54.4],
    ],
  ],
  [
    'cta',
    [
      ['Zajmie', 55.2],
      ['Ci', 55.52],
      ['to', 55.64],
      ['minutę.', 55.76],
    ],
  ],
  [
    'cta',
    [
      ['Za', 56.48],
      ['siedem', 56.72],
      ['dni', 57.12],
      ['zobaczysz,', 57.6],
      ['co', 58.24],
      ['jest', 58.4],
      ['zrobione.', 58.68],
    ],
  ],
]

/** Początek każdego ujęcia — do animacji liczonych od wejścia ujęcia. */
export const SHOT_STARTS: [ShotId, number][] = LINES.reduce<[ShotId, number][]>((acc, [shot, words]) => (acc.length && acc[acc.length - 1][0] === shot ? acc : [...acc, [shot, words[0][1]]]), [])

export function frame(t: number) {
  let line = 0
  for (let i = 0; i < LINES.length; i++) if (LINES[i][1][0][1] <= t) line = i
  const shot = LINES[line][0]
  let from = 0
  for (const [id, at] of SHOT_STARTS) if (at <= t && id === shot) from = at
  return { line, shot, local: t - from }
}

export const TRANSCRIPT = LINES.map(([, words]) => words.map(([w]) => w).join(' ')).join(' ')
