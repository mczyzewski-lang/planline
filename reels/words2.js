// Word timings of the ten "tips" voiceovers: "word@start" (seconds), cta = start of the closing line.
const parse = (s) => s.trim().split(/\s+/).map((w) => { const [text, at] = w.split('@'); return { text, at: +at } })

export const TIPS = {
  t1: {
    dur: 29.7, cta: 25.12,
    words: parse(`Tak@0 planuję@.36 cały@.8 tydzień@1.2 w@1.68 pięć@1.84 minut.@2.08 Trzy@2.96 kroki.@3.2 Krok@4 pierwszy:@4.24 jeden@5.2 cel@5.6 na@5.92 ten@6.08 tydzień.@6.24 Jedno@7.04 zdanie.@7.44 Krok@8.32 drugi:@8.64 trzy@9.44 zadania,@9.68 które@10.24 najbardziej@10.64 do@11.28 niego@11.44 przybliżają.@11.68 Nie@12.72 dziesięć.@12.96 Trzy.@13.76 Krok@14.56 trzeci:@14.88 każde@15.68 dostaje@16.16 swój@16.64 dzień.@16.96 Poniedziałek,@17.44 środa,@18.4 piątek.@19.04 Reszta@19.92 listy@20.36 może@20.64 się@20.88 posypać.@21.08 Jeśli@21.84 te@22.24 trzy@22.48 są@22.72 zrobione,@22.96 tydzień@23.76 był@24.16 dobry.@24.32 Napisz@25.12 „gwiazda”@25.6 w@26.21 komentarzu.@26.32 Wyślę@27.2 Ci@27.52 plan@27.68 tygodnia@27.92 na@28.48 jednej@28.64 stronie.@28.96`),
  },
  t2: {
    dur: 29.4, cta: 24.72,
    words: parse(`Trzy@0 pytania,@.32 które@.96 w@1.24 minutę@1.36 skracają@1.92 listę@2.48 z@2.84 czterdziestu@2.96 zadań@3.6 do@4.24 trzech.@4.4 Pierwsze:@5.2 czy@6 to@6.16 przybliża@6.32 do@6.88 celu?@7.04 Drugie:@7.84 czy@8.56 da@8.88 duży@9.12 efekt?@9.52 Trzecie:@10.32 czy@11.04 nie@11.2 może@11.32 poczekać@11.6 do@12.08 przyszłego@12.2 tygodnia?@12.72 Trzy@13.6 razy@13.84 tak:@14.24 zadanie@14.88 dostaje@15.4 gwiazdkę.@15.84 Dwa@16.72 razy@16.96 tak:@17.36 czeka.@18 Raz@18.72 albo@19.04 wcale:@19.28 to@20.08 tło.@20.32 Zrób@21.04 ten@21.28 test@21.52 w@21.8 poniedziałek@21.92 rano,@22.52 zanim@23.04 otworzysz@23.44 skrzynkę.@23.92 Napisz@24.72 „gwiazda”@25.28 w@25.92 komentarzu.@26 Wyślę@26.88 Ci@27.2 plan@27.36 tygodnia@27.6 na@28.16 jednej@28.32 stronie.@28.76`),
  },
  t3: {
    dur: 29.6, cta: 24.8,
    words: parse(`Jedna@0 zmiana@.32 w@.72 kalendarzu,@.8 która@1.68 przesuwa@2 cel@2.48 bardziej@2.8 niż@3.36 osiem@3.68 godzin@4.08 pracy.@4.4 Pierwsze@5.28 dziewięćdziesiąt@5.68 minut@6.32 dnia@6.72 należy@7.28 do@7.68 zadania@7.84 z@8.2 gwiazdką.@8.32 Bez@9.28 poczty.@9.6 Bez@10.32 telefonu.@10.56 Bez@11.52 szybkiego@11.8 sprawdzenia@12.32 czegokolwiek.@12.88 Dopiero@14 potem@14.4 reszta.@14.88 Powód@15.6 jest@15.92 prosty.@16.16 Najważniejsze@16.96 zadanie@17.68 jest@18.16 zwykle@18.48 najtrudniejsze,@18.84 a@19.96 rano@20.08 masz@20.64 na@20.88 nie@21.04 najwięcej@21.2 siły.@21.84 O@22.44 piętnastej@22.56 już@23.44 go@23.64 nie@23.76 zaczniesz.@23.92 Napisz@24.8 „gwiazda”@25.36 w@26 komentarzu.@26.16 Wyślę@27.04 Ci@27.36 plan@27.52 tygodnia@27.76 na@28.32 jednej@28.48 stronie.@28.8`),
  },
  t4: {
    dur: 28.9, cta: 23.92,
    words: parse(`Najważniejsza@0 lista@.8 w@1.16 firmie@1.28 to@1.92 nie@2.24 lista@2.48 zadań.@2.88 To@3.68 lista:@3.84 nie@4.64 w@4.84 tym@4.96 tygodniu.@5.12 Zapisz@6.16 wszystko,@6.64 co@7.2 chcesz@7.32 zrobić.@7.6 Wybierz@8.48 trzy@9.04 rzeczy.@9.36 Całą@10.08 resztę@10.4 przenieś@10.88 na@11.36 drugą@11.52 listę@11.92 i@12.48 podpisz@12.64 ją:@13.16 nie@13.68 w@13.88 tym@13.96 tygodniu.@14.16 Nie@15.04 usuwasz.@15.2 Odkładasz@16.08 świadomie.@16.8 Dzięki@17.76 temu@18.08 głowa@18.48 przestaje@18.92 o@19.52 tym@19.6 przypominać,@19.76 a@20.6 Ty@20.8 przestajesz@21.12 zaczynać@21.76 dziesięć@22.32 rzeczy@22.72 naraz.@23.16 Napisz@23.92 „gwiazda”@24.48 w@25.12 komentarzu.@25.24 Wyślę@26.16 Ci@26.48 plan@26.72 tygodnia@26.96 na@27.6 jednej@27.76 stronie.@28.16`),
  },
  t5: {
    dur: 30.7, cta: 26.08,
    words: parse(`Wzór@0 na@.4 cel,@.64 który@1.12 da@1.44 się@1.68 zrealizować.@1.84 Jedno@3.04 zdanie,@3.36 trzy@4 elementy.@4.24 Co,@5.2 ile,@5.76 do@6.32 kiedy.@6.48 Nie:@7.36 rozwinąć@8 firmę.@8.56 Tylko:@9.36 dziesięciu@10.08 nowych@10.64 klientów@10.96 do@11.6 końca@11.76 marca.@12.08 Jeśli@12.96 nie@13.28 umiesz@13.44 wpisać@13.76 liczby@14.28 i@14.6 daty,@14.72 to@15.44 jeszcze@15.6 nie@15.84 jest@16.12 cel,@16.4 tylko@16.92 życzenie.@17.2 I@18.24 druga@18.4 zasada:@18.72 jeden@19.6 taki@20 cel@20.32 naraz.@20.56 Kolejny@21.28 dopiero,@21.92 gdy@22.45 ten@22.72 będzie@23 zrobiony@23.28 albo@24 świadomie@24.48 odpuszczony.@25.04 Napisz@26.08 „gwiazda”@26.64 w@27.2 komentarzu.@27.28 Wyślę@28.16 Ci@28.48 plan@28.64 tygodnia@28.88 na@29.44 jednej@29.6 stronie.@29.92`),
  },
  t6: {
    dur: 27.7, cta: 22.88,
    words: parse(`Dziesięć@0 minut@.48 w@.8 piątek,@.96 które@1.52 oszczędzają@1.92 Ci@2.56 cały@2.88 poniedziałek.@3.2 Trzy@4.4 pytania.@4.64 Które@5.52 z@5.84 trzech@6 gwiazdek@6.32 zrobiłem?@6.8 Co@7.76 mnie@7.96 zatrzymało@8.16 przy@8.8 tych@9.04 niezrobionych?@9.28 Jakie@10.56 trzy@10.96 wybieram@11.36 na@11.88 przyszły@12 tydzień?@12.4 Zapisz@13.28 odpowiedzi@13.68 i@14.48 zamknij@14.72 komputer.@15.2 W@16.08 poniedziałek@16.24 nie@16.96 zaczynasz@17.12 od@17.68 zastanawiania@17.84 się,@18.64 od@18.88 czego@19.04 zacząć.@19.36 Zaczynasz@20.24 od@21.04 pierwszej@21.36 gwiazdki.@21.84 Napisz@22.88 „gwiazda”@23.36 w@23.97 komentarzu.@24.08 Wyślę@25.04 Ci@25.36 plan@25.52 tygodnia@25.76 na@26.4 jednej@26.56 stronie.@26.96`),
  },
  t7: {
    dur: 28.2, cta: 23.52,
    words: parse(`Jeśli@0 odkładasz@.4 zadanie@.96 trzeci@1.44 tydzień,@1.84 zrób@2.64 z@2.92 nim@3.08 jedną@3.28 rzecz.@3.76 Podziel@4.48 je@4.84 na@4.96 kroki,@5.12 z@5.57 których@5.68 pierwszy@6.04 zajmie@6.72 piętnaście@7.12 minut.@7.84 Nie:@8.8 przygotować@9.44 ofertę.@10.16 Tylko:@11.04 wypisać@11.92 pięć@12.64 punktów@12.96 oferty.@13.44 Odkładasz@14.4 nie@15.04 dlatego,@15.24 że@15.76 jesteś@15.88 leniwy.@16.28 Odkładasz,@17.12 bo@17.92 nie@18.16 wiesz,@18.36 od@18.67 czego@18.8 zacząć.@19.04 Piętnastominutowy@19.92 pierwszy@21.04 krok@21.52 usuwa@22 ten@22.4 problem.@22.64 Napisz@23.52 „gwiazda”@24.08 w@24.72 komentarzu.@24.8 Wyślę@25.76 Ci@26.08 plan@26.24 tygodnia@26.48 na@27 jednej@27.12 stronie.@27.44`),
  },
  t8: {
    dur: 28.8, cta: 23.68,
    words: parse(`Zasada@0 jednego@.6 zadania,@1.12 przy@1.8 której@2 nawet@2.48 zły@2.96 dzień@3.28 się@3.68 liczy.@3.92 Każdego@4.8 dnia@5.28 wybierasz@5.68 jedno@6.32 zadanie,@6.68 które@7.2 musi@7.72 być@8 zrobione.@8.2 Jedno.@9.2 Jeśli@10.08 zrobisz@10.36 tylko@10.8 je,@11.24 dzień@11.76 jest@12.08 zaliczony.@12.4 Wszystko@13.28 ponad@13.88 to@14.24 jest@14.64 premią.@14.88 Pięć@15.76 takich@16.08 dni@16.48 to@16.96 pięć@17.32 kroków@17.6 do@18 celu@18.16 w@18.4 tygodniu.@18.48 Większość@19.36 ludzi@19.88 robi@20.2 dwadzieścia@20.48 rzeczy@21.12 dziennie@21.44 i@22.08 żadnego@22.24 kroku.@22.8 Napisz@23.68 „gwiazda”@24.24 w@24.88 komentarzu.@25.04 Wyślę@26 Ci@26.32 plan@26.48 tygodnia@26.8 na@27.44 jednej@27.68 stronie.@28`),
  },
  t9: {
    dur: 28.8, cta: 23.92,
    words: parse(`Jak@0 zmieścić@.32 faktury,@.8 ZUS@1.76 i@2.16 klientów@2.32 w@2.96 jednym@3.12 tygodniu,@3.52 żeby@4.32 cel@4.64 nie@4.96 stanął.@5.2 Obowiązki@5.92 dostają@6.64 stałe@7.2 okno.@7.6 Na@8.32 przykład@8.44 czwartek@9.04 po@9.52 południu:@9.68 faktury,@10.4 urząd,@11.28 papiery.@11.8 Wszystko,@12.56 co@13.12 wpadnie@13.28 w@13.72 tygodniu,@13.84 czeka@14.48 do@14.8 czwartku.@14.92 Trzy@15.84 gwiazdki@16.08 mają@16.72 swoje@17.04 dni@17.36 wcześniej.@17.6 Obowiązki@18.4 musisz@19.36 zrobić.@19.8 Ale@20.56 nie@20.88 muszą@21.04 zajmować@21.36 Ci@21.92 poniedziałkowego@22.16 poranka.@22.96 Napisz@23.92 „gwiazda”@24.48 w@25.04 komentarzu.@25.23 Wyślę@26.08 Ci@26.4 plan@26.56 tygodnia@26.8 na@27.44 jednej@27.6 stronie.@28`),
  },
  t10: {
    dur: 29.9, cta: 25.2,
    words: parse(`Trzy@0 sygnały,@.32 że@1.16 pracujesz@1.28 nad@1.92 złym@2.16 celem.@2.56 Sprawdź@3.36 po@3.84 dwóch@3.96 tygodniach.@4.24 Pierwszy:@5.28 nie@6.16 umiesz@6.4 wymienić@6.68 trzech@7.28 zadań,@7.68 które@8.24 do@8.52 niego@8.64 prowadzą.@8.88 Drugi:@9.92 przez@10.72 dwa@10.96 tygodnie@11.2 nie@12 zrobiłeś@12.16 żadnego@12.8 z@13.36 nich.@13.44 Trzeci:@14.24 gdyby@15.12 cel@15.44 zniknął,@15.68 poczułbyś@16.56 ulgę.@17.2 Dwa@18.16 z@18.48 trzech:@18.56 zmień@19.44 cel,@19.84 nie@20.56 siebie.@20.8 Zły@21.6 cel@21.92 zabiera@22.4 więcej@22.88 czasu@23.36 niż@23.76 brak@24 celu.@24.32 Napisz@25.2 „gwiazda”@25.76 w@26.4 komentarzu.@26.48 Wyślę@27.44 Ci@27.76 plan@27.92 tygodnia@28.16 na@28.72 jednej@28.84 stronie.@29.24`),
  },
}
