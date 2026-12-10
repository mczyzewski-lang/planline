/** Film na /doers: lektor (53 s) rozpisany na linie napisów i ujęcia. Czasy słów pochodzą z nagrania. */
export type ShotId = 'goal' | 'seven' | 'move' | 'you' | 'gap' | 'list' | 'rule' | 'one' | 'three' | 'sheet' | 'app' | 'done' | 'price' | 'why' | 'cta'
export const FILM_SRC = '/doers-media/doers-vsl.mp3'
export const FILM_LENGTH = 53.3
/** [ujęcie, słowa: tekst i sekunda, w której pada] */
export const LINES: [ShotId, [string, number][]][] = [
  [
    'goal',
    [
      ['Masz', 0.0],
      ['cel,', 0.4],
      ['który', 0.68],
      ['odkładasz', 0.96],
      ['od', 1.413],
      ['miesięcy?', 1.52],
    ],
  ],
  [
    'seven',
    [
      ['Daj', 2.56],
      ['mi', 2.8],
      ['siedem', 2.96],
      ['dni.', 3.36],
    ],
  ],
  [
    'move',
    [
      ['Ruszysz', 3.92],
      ['go', 4.32],
      ['z', 4.44],
      ['miejsca.', 4.56],
    ],
  ],
  [
    'you',
    [
      ['Problem', 5.44],
      ['to', 5.92],
      ['nie', 6.16],
      ['lenistwo.', 6.32],
    ],
  ],
  [
    'you',
    [
      ['Ani', 7.2],
      ['brak', 7.44],
      ['czasu.', 7.68],
    ],
  ],
  [
    'gap',
    [
      ['Twój', 8.4],
      ['cel', 8.8],
      ['nie', 9.36],
      ['ma', 9.6],
      ['zadań.', 9.76],
    ],
  ],
  [
    'gap',
    [
      ['A', 10.48],
      ['Twoje', 10.64],
      ['zadania', 10.96],
      ['nie', 11.76],
      ['mają', 11.92],
      ['celu.', 12.24],
    ],
  ],
  [
    'list',
    [
      ['Dlatego', 12.96],
      ['robisz', 13.44],
      ['dużo.', 13.84],
    ],
  ],
  [
    'list',
    [
      ['I', 14.56],
      ['stoisz', 14.72],
      ['w', 15.16],
      ['miejscu.', 15.28],
    ],
  ],
  [
    'rule',
    [
      ['Metoda', 16.24],
      ['jest', 16.72],
      ['prosta.', 16.88],
    ],
  ],
  [
    'one',
    [
      ['Jeden', 17.76],
      ['cel.', 18.16],
    ],
  ],
  [
    'three',
    [
      ['Trzy', 18.72],
      ['kluczowe', 19.04],
      ['zadania', 19.52],
      ['na', 19.96],
      ['tydzień.', 20.08],
    ],
  ],
  [
    'three',
    [
      ['Te,', 20.72],
      ['bez', 21.12],
      ['których', 21.36],
      ['cel', 21.76],
      ['nie', 22.24],
      ['ruszy.', 22.52],
    ],
  ],
  [
    'sheet',
    [
      ['Poniżej', 23.12],
      ['jest', 23.68],
      ['krótki', 24.0],
      ['arkusz.', 24.4],
    ],
  ],
  [
    'sheet',
    [
      ['Trzy', 25.12],
      ['pytania,', 25.36],
      ['pięć', 26.08],
      ['minut.', 26.4],
    ],
  ],
  [
    'sheet',
    [
      ['Zapisujesz', 27.04],
      ['cel,', 27.68],
      ['plan', 28.24],
      ['na', 28.64],
      ['ten', 28.8],
      ['tydzień', 28.96],
      ['i', 29.52],
      ['trzy', 29.68],
      ['zadania.', 29.92],
    ],
  ],
  [
    'app',
    [
      ['Jednym', 30.8],
      ['kliknięciem', 31.2],
      ['lądują', 31.92],
      ['w', 32.36],
      ['Planline.', 32.48],
    ],
  ],
  [
    'app',
    [
      ['W', 33.2],
      ['Twoim', 33.36],
      ['planie', 33.76],
      ['tygodnia,', 34.08],
      ['na', 34.8],
      ['konkretne', 34.96],
      ['dni.', 35.6],
    ],
  ],
  [
    'done',
    [
      ['Potem', 36.16],
      ['zostaje', 36.72],
      ['tylko', 37.2],
      ['je', 37.52],
      ['zrobić.', 37.68],
    ],
  ],
  [
    'price',
    [
      ['Ile', 38.56],
      ['to', 38.8],
      ['kosztuje?', 38.96],
    ],
  ],
  ['price', [['Zero.', 39.92]]],
  [
    'price',
    [
      ['Bez', 40.56],
      ['karty.', 40.88],
    ],
  ],
  [
    'price',
    [
      ['Bez', 41.52],
      ['zakładania', 41.76],
      ['konta.', 42.4],
    ],
  ],
  [
    'why',
    [
      ['Dlaczego', 43.12],
      ['za', 43.6],
      ['darmo?', 43.76],
    ],
  ],
  [
    'why',
    [
      ['Bo', 44.48],
      ['jeśli', 44.64],
      ['ten', 44.96],
      ['tydzień', 45.28],
      ['ruszy', 45.76],
      ['Twój', 46.0],
      ['cel', 46.24],
      ['z', 46.48],
      ['miejsca,', 46.56],
    ],
  ],
  [
    'why',
    [
      ['zostaniesz', 47.36],
      ['z', 47.88],
      ['nami', 48.0],
      ['na', 48.24],
      ['dłużej.', 48.4],
    ],
  ],
  [
    'cta',
    [
      ['Odpowiedz', 49.2],
      ['poniżej', 49.76],
      ['na', 50.24],
      ['pierwsze', 50.4],
      ['pytanie.', 50.8],
    ],
  ],
  [
    'cta',
    [
      ['Co', 51.68],
      ['chcesz', 51.92],
      ['osiągnąć?', 52.4],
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
