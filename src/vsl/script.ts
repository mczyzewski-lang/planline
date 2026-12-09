/**
 * Scenariusz filmu /vsl: dziewięć scen, każda z początkiem na wspólnej ścieżce lektora
 * (public/vsl-media/north-star.mp3) i napisami z czasem liczonym od początku sceny.
 */
export interface Scene {
  id: 'hook' | 'problem' | 'me' | 'types' | 'research' | 'companies' | 'method' | 'system' | 'cta'
  /** początek sceny na ścieżce dźwiękowej, w sekundach */
  at: number
  /** napisy: [sekunda od początku sceny, tekst] */
  lines: [number, string][]
}

export const DURATION = 215.2

export const SCENES: Scene[] = [
  {
    id: 'hook',
    at: 0,
    lines: [
      [0, 'Styczeń. Znowu planujesz rok.'],
      [2.88, 'I jeśli nic nie zmienisz, w marcu nie będziesz pamiętać, co zaplanowałeś.'],
      [7.52, 'To nie jest problem dyscypliny.'],
      [9.44, 'To jest problem metody.'],
      [11.2, 'Daj mi trzy minuty, a pokażę Ci, jak planować tak, żeby naprawdę osiągać.'],
    ],
  },
  {
    id: 'problem',
    at: 16.97,
    lines: [
      [0, 'Większość ludzi nie ma za mało czasu.'],
      [2.88, 'Ma za dużo zadań, które tylko wyglądają jak praca.'],
      [6.64, 'Na liście jest czterdzieści pozycji.'],
      [9.04, 'Odhaczasz piętnaście.'],
      [10.64, 'Czujesz się produktywny.'],
      [12.32, 'A cel stoi w miejscu.'],
    ],
  },
  {
    id: 'me',
    at: 32.04,
    lines: [
      [0, 'Wiem, bo sam tak robiłem.'],
      [2.32, 'Zbudowałem Pravną.'],
      [3.76, 'Otworzyłem nowy etap Risify.'],
      [6.08, 'Buduję Budaro.'],
      [7.36, 'I mimo to łapałem się na tym, że zamiast układać lejek sprzedaży i kampanie,'],
      [12.64, 'dopieszczałem animacje i testowałem nowe narzędzia.'],
      [16, 'Bo to było przyjemniejsze.'],
    ],
  },
  {
    id: 'types',
    at: 50.53,
    lines: [
      [0, 'Są trzy rodzaje produktywności.'],
      [2.48, 'Strategiczna: lejek, kampanie, sprzedaż.'],
      [6, 'Ogromna wartość dla celu, mało satysfakcji od razu.'],
      [9.92, 'Najtrudniej ją zacząć.'],
      [11.76, 'Użyteczna: porządki, automatyzacje, ulepszanie własnego systemu.'],
      [16.64, 'Trochę pomaga i miło się ją robi.'],
      [19.28, 'I stymulująca: nowe funkcje, eksperymenty, zabawki.'],
      [23.84, 'Daje najwięcej frajdy, najtrudniej się od niej oderwać,'],
      [27.16, 'a do celu prawie nie przybliża.'],
      [29.44, 'Paradoks: to, co najważniejsze, najtrudniej zacząć.'],
      [33.84, 'To, co najmniej ważne, najtrudniej skończyć.'],
    ],
  },
  {
    id: 'research',
    at: 88.14,
    lines: [
      [0, 'To nie jest tylko moje wrażenie.'],
      [2.24, 'Prof. Gloria Mark zmierzyła, że na jednym ekranie utrzymujemy uwagę średnio 47 sekund.'],
      [11.48, 'A powrót do przerwanego zadania zajmuje około 25 minut.'],
      [16.24, 'Sophie Leroy pokazała, że po przeskoczeniu na inną rzecz część uwagi zostaje przy poprzedniej.'],
      [22.64, 'Locke i Latham, po 35 latach badań, doszli do prostego wniosku:'],
      [28.36, 'konkretny, trudny cel daje lepsze wyniki niż samo „postaram się”.'],
    ],
  },
  {
    id: 'companies',
    at: 122.15,
    lines: [
      [0, 'Najlepsze firmy to wiedzą.'],
      [1.92, 'Airbnb patrzy na zarezerwowane noce.'],
      [4.96, 'Spotify na czas słuchania.'],
      [7.36, 'Jedna liczba, do której porównujesz każdą decyzję.'],
      [10.88, 'Instagram miał 13 osób, kiedy został kupiony za miliard dolarów.'],
      [15.68, 'WhatsApp miał 55 pracowników, kiedy został kupiony za 19 miliardów.'],
      [21.36, 'Do dużych rzeczy nie potrzeba wielkich systemów.'],
      [24.4, 'Potrzeba właściwej metody.'],
    ],
  },
  {
    id: 'method',
    at: 149.28,
    lines: [
      [0, 'Ta metoda nazywa się North Star.'],
      [3.04, 'Krok pierwszy: jeden główny cel.'],
      [6, 'Co chcesz osiągnąć, po czym poznasz, że się udało, i do kiedy.'],
      [10.56, 'Krok drugi: co tydzień wybierasz najwyżej trzy kluczowe zadania,'],
      [16.28, 'i oznaczasz je gwiazdką.'],
      [18.08, 'Krok trzeci: zaczynasz dzień od gwiazdki.'],
      [21.28, 'Jeśli zrobisz tylko je, tydzień był dobry.'],
      [24.24, 'Reszta może poczekać.'],
    ],
  },
  {
    id: 'system',
    at: 175.79,
    lines: [
      [0, 'Planline to system zbudowany wokół tej metody.'],
      [3.36, 'Twój cel jest zawsze na górze.'],
      [5.84, 'Gwiazdki pokazują drogę tydzień po tygodniu, aż do terminu.'],
      [10.08, 'Tryb skupienia pomaga zacząć to, co trudne.'],
      [13.36, 'A czego nie zdążysz, samo przechodzi na kolejny dzień.'],
      [16.64, 'Nie musisz o wszystkim pamiętać.'],
      [18.64, 'Wystarczy, że idziesz za gwiazdą.'],
    ],
  },
  {
    id: 'cta',
    at: 197.65,
    lines: [
      [0, 'Pod tym filmem są trzy pytania.'],
      [2.48, 'Co chcesz osiągnąć.'],
      [4.08, 'Po czym poznasz, że się udało.'],
      [6.24, 'I do kiedy.'],
      [7.6, 'Odpowiedz na nie teraz, zajmie Ci to minutę.'],
      [10.48, 'Kiedy klikniesz, system się uruchomi i zobaczysz swoją drogę do celu.'],
      [14.96, 'Styczeń to dobry moment.'],
      [16.8, 'Zaczynamy.'],
    ],
  },
]

/** Scena, jej numer, czas od jej początku i bieżący napis dla danej sekundy filmu. */
export function at(time: number) {
  let index = 0
  for (let i = 0; i < SCENES.length; i++) if (time >= SCENES[i].at) index = i
  const scene = SCENES[index]
  const local = time - scene.at
  let line = scene.lines[0][1]
  for (const [t, text] of scene.lines) if (local >= t) line = text
  return { scene, index, local, line }
}

/** Trzy rodzaje produktywności i cztery parametry każdego z nich (wartości poglądowe, 0–1). */
export const TYPES = [
  {
    key: 'strategic',
    name: 'Strategiczna',
    what: 'Lejek, kampanie, sprzedaż, mechanizmy wzrostu.',
    at: 2.48,
    bars: [0.95, 0.45, 0.85, 0.3],
  },
  {
    key: 'useful',
    name: 'Użyteczna',
    what: 'Porządki, automatyzacje, ulepszanie własnego systemu.',
    at: 11.76,
    bars: [0.5, 0.8, 0.25, 0.75],
  },
  {
    key: 'stimulating',
    name: 'Stymulująca',
    what: 'Nowe funkcje, eksperymenty, testowanie narzędzi bez celu.',
    at: 19.28,
    bars: [0.2, 0.95, 0.1, 0.95],
  },
] as const

export const PARAMS = ['Wartość dla North Star', 'Natychmiastowa satysfakcja', 'Trudność rozpoczęcia', 'Trudność oderwania się'] as const
