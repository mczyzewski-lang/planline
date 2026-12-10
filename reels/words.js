// Word timings of the five voiceovers: "word@start" (seconds), cta = start of the closing line.
const parse = (s) => s.trim().split(/\s+/).map((w) => { const [text, at] = w.split('@'); return { text, at: +at } })

export const REELS = {
  1: {
    dur: 27.6, cta: 22.96,
    words: parse(`Żeglarze@0 nie@.64 patrzyli@.8 na@1.28 fale.@1.44 Patrzyli@2.24 na@2.8 jedną@3.04 gwiazdę.@3.52 Fale@4.56 to@5.12 Twoja@5.28 lista@5.76 zadań.@6 Zawsze@6.8 coś@7.2 się@7.44 rusza,@7.68 zawsze@8.24 jest@8.64 co@8.88 robić.@9.04 Gwiazda@9.76 to@10.64 jeden@10.88 cel.@11.28 Zanim@12 cokolwiek@12.28 zrobisz,@12.8 zadaj@13.52 jedno@14 pytanie.@14.4 Czy@15.28 to@15.44 płynie@15.64 w@15.96 stronę@16.08 gwiazdy?@16.48 Jeśli@17.36 nie,@17.76 to@18.32 są@18.44 tylko@18.72 fale.@19.12 Większość@19.92 ludzi@20.44 cały@20.88 rok@21.28 walczy@21.6 z@21.96 falami.@22.08 Zobacz,@22.96 jak@23.52 osiągać@23.76 cele@24.32 metodą@24.64 Gwiazdy@25.12 Północnej.@25.6 Link@26.56 w@26.84 opisie.@26.96`),
  },
  2: {
    dur: 26.8, cta: 21.76,
    words: parse(`Masz@0 pięć@.4 celów@.72 na@1.08 ten@1.2 rok?@1.52 To@2.08 nie@2.24 masz@2.4 żadnego.@2.6 Każdy@3.6 ciągnie@4.04 w@4.36 inną@4.48 stronę,@4.88 więc@5.28 stoisz@5.76 w@6.13 miejscu.@6.24 Zadaj@7.36 sobie@7.68 jedno@8.16 pytanie.@8.56 Gdyby@9.52 w@9.84 tym@9.96 roku@10.16 udała@10.56 się@10.96 tylko@11.2 jedna@11.68 rzecz,@12.08 to@12.8 która@12.96 sprawiłaby,@13.4 że@14.16 reszta@14.32 jest@14.72 łatwiejsza@15 albo@15.76 niepotrzebna?@16.08 To@17.28 jest@17.56 Twój@17.76 cel.@18.08 Pozostałe@18.72 cztery@19.28 poczekają@19.84 na@20.44 swoją@20.56 kolej.@20.88 Zobacz,@21.76 jak@22.32 osiągać@22.56 cele@23.12 metodą@23.52 Gwiazdy@24.08 Północnej.@24.56 Link@25.6 w@26 opisie.@26.08`),
  },
  3: {
    dur: 24.8, cta: 20.24,
    words: parse(`Masz@0 czterdzieści@.4 zadań.@1.04 Ważne@1.84 są@2.24 trzy.@2.48 Znajdziesz@3.12 je@3.56 w@3.64 minutę.@3.76 Do@4.56 każdego@4.68 zadania@5.08 trzy@5.68 pytania.@5.92 Czy@6.8 przybliża@7.04 do@7.6 celu?@7.76 Czy@8.4 da@8.72 duży@8.96 efekt?@9.28 Czy@10.08 nie@10.24 może@10.36 czekać?@10.64 Trzy@11.52 razy@11.76 tak:@12.08 gwiazdka.@12.72 Reszta@13.68 to@14.08 tło.@14.24 Gwiazdek@14.96 jest@15.64 najwyżej@15.84 trzy@16.4 na@16.64 tydzień.@16.8 Masz@17.52 cztery?@17.76 To@18.56 jeszcze@18.8 nie@19.12 wybrałeś.@19.28 Zobacz,@20.24 jak@20.8 osiągać@21.04 cele@21.6 metodą@21.92 Gwiazdy@22.4 Północnej.@22.88 Link@23.76 w@24.03 opisie.@24.08`),
  },
  4: {
    dur: 27.7, cta: 22.96,
    words: parse(`Wiesz,@0 dlaczego@.37 cały@.8 dzień@1.12 coś@1.36 robisz,@1.72 a@2.24 cel@2.48 stoi?@2.8 To,@3.84 co@4.16 najbardziej@4.24 przybliża@4.84 do@5.36 celu,@5.52 najtrudniej@6.08 zacząć.@6.8 To,@7.68 co@7.84 najmniej,@8 najtrudniej@8.88 skończyć.@9.52 Poprawianie@10.56 logo@11.2 jest@11.6 przyjemne.@11.84 Telefon@12.88 do@13.36 klienta@13.48 nie.@14.32 Zgadnij,@15.12 co@15.68 robisz@15.92 o@16.28 dziewiątej@16.36 rano.@16.84 Dlatego@17.68 dzień@18.24 zaczynasz@18.72 od@19.24 gwiazdki.@19.36 Zanim@20.32 otworzysz@20.8 cokolwiek@21.36 innego.@22.04 Zobacz,@22.96 jak@23.52 osiągać@23.76 cele@24.32 metodą@24.76 Gwiazdy@25.2 Północnej.@25.68 Link@26.56 w@26.88 opisie.@26.96`),
  },
  5: {
    dur: 28.7, cta: 24.16,
    words: parse(`Skąd@0 wiesz,@.48 że@.92 to@1.04 był@1.24 dobry@1.44 tydzień?@1.76 Większość@2.56 ludzi@3.12 nie@3.44 wie.@3.68 Liczą@4.24 odhaczone@4.64 zadania.@5.2 Pięćdziesiąt@6 zrobionych,@6.56 a@7.48 cel@7.68 tam,@8.24 gdzie@8.48 był.@8.72 Jest@9.36 prostszy@9.68 sposób.@10.16 Trzy@11.04 gwiazdki@11.28 na@11.76 tydzień.@11.92 Zrobione?@12.56 Tydzień@13.44 był@13.76 dobry,@13.92 nawet@14.64 jeśli@15.12 reszta@15.52 się@15.84 posypała.@16.08 Niezrobione?@16.96 Tydzień@18 był@18.4 zły,@18.64 nawet@19.28 z@19.68 pięćdziesięcioma@19.84 odhaczeniami.@20.56 Przestań@21.6 mierzyć@22.08 tydzień@22.48 liczbą@22.96 zadań.@23.36 Zobacz,@24.16 jak@24.64 osiągać@24.92 cele@25.36 metodą@25.76 Gwiazdy@26.24 Północnej.@26.64 Link@27.6 w@27.87 opisie.@27.92`),
  },
}
