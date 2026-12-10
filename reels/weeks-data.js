// Week-by-week planner reels. A task starting with "*" is a key (starred) task.
// `say` is the spoken line for the phase; `at` holds sentence start times from the voiceover:
// hook, one per phase, stars line, cta, end.

export const WEEKS = {
  w1: {
    weeksWord: 'dwadzieścia cztery tygodnie',
    title: ['FIRMA USŁUGOWA,', 'KTÓRA ZARABIA'],
    hook: 'Gotowy plan na dwadzieścia cztery tygodnie, zgodnie z metodologią Północnej Gwiazdy: firma usługowa, która zarabia.', v2: true,
    start: 'Umiesz coś, za co ludzie płacą',
    goal: 'Stali klienci i przewidywalny przychód',
    phases: [
      { name: 'Oferta', say: 'Pierwszy miesiąc: wybierasz jedną usługę, jeden typ klienta i spisujesz ofertę na jednej stronie.', weeks: [
        ['*Wybierz jedną usługę', 'Spisz, co już sprzedałeś', 'Lista 10 byłych klientów'],
        ['*Wybierz jeden typ klienta', 'Zadzwoń do 3 klientów', 'Spisz ich słowa o problemie'],
        ['*Cena za efekt, nie za godzinę', 'Policz swoją stawkę', 'Sprawdź 5 ofert konkurencji'],
        ['*Oferta na jednej stronie', 'Prosta strona z ofertą', 'Jeden przycisk kontaktu', 'Profil LinkedIn pod ofertę'],
      ] },
      { name: 'Pierwsi klienci', say: 'Drugi: wysyłasz dziesięć wiadomości dziennie, aż wpadnie pierwsza płatna realizacja z zaliczką.', weeks: [
        ['*Lista 50 firm do kontaktu', 'Znajdź osobę decyzyjną', 'Szablon pierwszej wiadomości'],
        ['*10 rozmów z ludźmi, których znasz', 'Poproś o 2 polecenia', 'Notatka po każdej rozmowie'],
        ['*10 wiadomości dziennie', 'Odpowiedz w 24 godziny', 'Tabela wszystkich kontaktów'],
        ['*Pierwsza płatna realizacja', '*Zaliczka przed startem', 'Umowa na jednej stronie'],
      ] },
      { name: 'Dowody', say: 'Trzeci: mierzysz efekt u klienta i opisujesz trzy realizacje na stronie.', weeks: [
        ['*Zmierz efekt u klienta', 'Zdjęcia przed i po', 'Zgoda na publikację'],
        ['*Opisz pierwszą realizację', 'Poproś o opinię', 'Dodaj ją na stronę'],
        ['*Druga i trzecia realizacja', 'Ten sam schemat opisu', 'Opinia z imieniem i firmą'],
        ['*3 case study na stronie', 'Wyślij je do 20 firm', 'Podnieś cenę o 10%'],
      ] },
      { name: 'Proces', say: 'Czwarty: spisujesz kroki realizacji i skracasz ją o jedną piątą.', weeks: [
        ['*Spisz kroki realizacji', 'Lista pytań na start', 'Checklista odbioru'],
        ['*Szablon oferty i umowy', 'Szablon faktury', 'Automatyczne przypomnienie'],
        ['*Jeden termin oddania', 'Raport dla klienta', 'Stała godzina kontaktu'],
        ['*Skróć realizację o 20%', 'Usuń 3 zbędne kroki', 'Pakiet zamiast wyceny'],
      ] },
      { name: 'Stały dopływ', say: 'Piąty: wybierasz jeden kanał i publikujesz co tydzień, aż masz pięć zapytań tygodniowo.', weeks: [
        ['*Wybierz jeden kanał', 'Plan treści na 4 tygodnie', '3 tematy od klientów'],
        ['*Jeden post w tygodniu', 'Prośba o polecenie', 'Odpowiedz na każdy komentarz'],
        ['*Newsletter do kontaktów', 'Formularz zapisu', 'Jeden mail co 2 tygodnie'],
        ['*5 zapytań tygodniowo', 'Policz, skąd przyszły', 'Wytnij kanał bez efektu'],
      ] },
      { name: 'Stabilność', say: 'Szósty: proponujesz pięciu klientom pakiet miesięczny i odkładasz rezerwę na trzy miesiące.', weeks: [
        ['*Pakiet miesięczny', 'Cena i zakres na stronie', 'Okres wypowiedzenia'],
        ['*Propozycja dla 5 klientów', 'Rozmowa o planie na rok', 'Umowa na 6 miesięcy'],
        ['*Wyższa cena dla nowych', 'Lista oczekujących', 'Odmów jednemu zleceniu'],
        ['*Rezerwa na 3 miesiące', '*Przegląd liczb co piątek', 'Plan na kolejne pół roku'],
      ] },
    ],
  },

  w2: {
    weeksWord: 'dwanaście tygodni',
    title: ['PIERWSI KLIENCI', 'B2B'],
    hook: 'Gotowy plan na dwanaście tygodni, zgodnie z metodologią Północnej Gwiazdy: pierwsi klienci dla firmy, która sprzedaje firmom.', v2: true,
    start: 'Masz usługę, nie masz klientów',
    goal: 'Pierwsze płatne współprace i polecenia',
    phases: [
      { name: 'Kto i co', say: 'Tygodnie jeden do trzech: opisujesz idealnego klienta jednym zdaniem i mieścisz ofertę na jednym ekranie.', weeks: [
        ['*Idealny klient w jednym zdaniu', 'Branża i wielkość firmy', 'Kto podejmuje decyzję'],
        ['*Problem, który rozwiązujesz', '5 rozmów o tym problemie', 'Spisz ich własne słowa'],
        ['*Oferta na jeden ekran', 'Trzy pakiety cenowe', 'Odpowiedzi na 5 obiekcji', 'Profil LinkedIn pod ofertę'],
      ] },
      { name: 'Kontakt', say: 'Cztery do sześciu: robisz listę stu firm i wysyłasz dziesięć wiadomości dziennie, z przypomnieniem po trzech i siedmiu dniach.', weeks: [
        ['*Lista 100 firm', 'Imię i stanowisko osoby', 'Jedno zdanie o każdej firmie'],
        ['*10 wiadomości dziennie', 'Szablon z jednym pytaniem', 'Bez załączników i cennika'],
        ['*Przypomnienie po 3 i 7 dniach', 'Tabela wszystkich kontaktów', 'Dzwonisz, gdy ktoś odpisze'],
      ] },
      { name: 'Rozmowy', say: 'Siedem do dziewięciu: osiem rozmów w tygodniu, oferta w dwadzieścia cztery godziny i płatny pilotaż dla trzech firm.', weeks: [
        ['*8 rozmów w tygodniu', '*Pytaj, zamiast prezentować', 'Lista 7 stałych pytań'],
        ['*Oferta w 24 godziny', 'Notatka po każdej rozmowie', 'Termin decyzji na piśmie'],
        ['*Pilotaż dla 3 firm', 'Jasny zakres i termin', 'Płatny, nawet jeśli tani'],
      ] },
      { name: 'Domknięcie', say: 'Dziesięć do dwunastu: pokazujesz raport z efektu, prosisz o polecenie i podwajasz to, co zadziałało.', weeks: [
        ['*Raport z efektu pilotażu', 'Rozmowa o dalszej pracy', 'Propozycja umowy'],
        ['*Prośba o polecenie', 'Case study z liczbami', 'Opinia z imieniem i firmą'],
        ['*Podwój to, co zadziałało', 'Wytnij to, co nie działa', 'Plan na kolejny kwartał'],
      ] },
    ],
  },

  w3: {
    weeksWord: 'dwadzieścia tygodni',
    title: ['Z ETATU', 'NA WŁASNĄ FIRMĘ'],
    hook: 'Gotowy plan na dwadzieścia tygodni, zgodnie z metodologią Północnej Gwiazdy: z etatu na własną firmę.', v2: true,
    start: 'Etat i pomysł w głowie',
    goal: 'Własna firma z klientami od pierwszego dnia',
    phases: [
      { name: 'Pomysł', say: 'Pierwszy miesiąc: po godzinach robisz dziesięć rozmów z możliwymi klientami i sprawdzasz swoją umowę o pracę.', weeks: [
        ['*Jedna usługa na początek', 'Spisz, co umiesz najlepiej', 'Komu to pomaga'],
        ['*10 rozmów z możliwymi klientami', 'Zapytaj, ile za to płacą', 'Notuj dokładne słowa'],
        ['*Sprawdź umowę o pracę', 'Zakaz konkurencji', 'Okres wypowiedzenia'],
        ['*Oferta na jednej stronie', 'Cena testowa', 'Stałe godziny po pracy'],
      ] },
      { name: 'Pierwsze pieniądze', say: 'Drugi: piszesz do dwudziestu znajomych i bierzesz pierwsze płatne zlecenie, jeszcze na etacie.', weeks: [
        ['*Napisz do 20 znajomych', 'Poproś o polecenie', 'Post o tym, co robisz'],
        ['*Pierwsze płatne zlecenie', 'Zaliczka na start', 'Umowa o dzieło lub zlecenie'],
        ['*Oddaj w terminie', 'Poproś o opinię', 'Spisz, ile to trwało'],
        ['*Drugi i trzeci klient', 'Podnieś cenę', 'Lista kolejnych kontaktów'],
      ] },
      { name: 'Poduszka', say: 'Trzeci: liczysz swoje miesięczne minimum i odkładasz poduszkę na sześć miesięcy życia.', weeks: [
        ['*Policz swoje minimum miesięczne', 'Spisz stałe wydatki', 'Zetnij trzy z nich'],
        ['*Osobne konto na poduszkę', 'Stały przelew po wypłacie', 'Cały dochód z firmy tam'],
        ['*Cel: 6 miesięcy życia', 'Spłać drogie raty', 'Wstrzymaj duże zakupy'],
        ['*Policz próg odejścia', 'Ile zleceń daje minimum', 'Data decyzji w kalendarzu'],
      ] },
      { name: 'Powtarzalność', say: 'Czwarty: prowadzisz trzech klientów równolegle, aż przychód z firmy to połowa pensji, trzy miesiące z rzędu.', weeks: [
        ['*3 klientów równolegle', 'Stały dzień na sprzedaż', 'Szablon oferty'],
        ['*Prosty proces realizacji', 'Checklista na start', 'Raport dla klienta'],
        ['*Pierwsza umowa miesięczna', 'Jeden kanał z zapytaniami', 'Prośby o polecenia'],
        ['*Przychód = połowa pensji', 'Trzy miesiące z rzędu', 'Lista oczekujących'],
      ] },
      { name: 'Przejście', say: 'Piąty: wybierasz formę działalności, składasz wypowiedzenie i masz plan na pierwsze dziewięćdziesiąt dni.', weeks: [
        ['*Wybierz formę działalności', 'Rozmowa z księgową', 'Konto firmowe'],
        ['*Próg przychodu i data odejścia', 'Rozmowa z szefem', 'Etat jako pierwszy klient?'],
        ['*Wypowiedzenie', 'Przekaż obowiązki', 'Rozstań się w zgodzie'],
        ['*Plan na pierwsze 90 dni', '*Pierwszy dzień we własnej firmie', 'Stały rytm tygodnia'],
      ] },
    ],
  },

  w4: {
    weeksWord: 'szesnaście tygodni',
    title: ['BAZA E-MAIL', 'OD ZERA'],
    hook: 'To jest gotowy plan na szesnaście tygodni: baza e-mail od zera do pierwszej sprzedaży.',
    start: 'Obserwujący są, kontaktów brak',
    goal: 'Własna lista ludzi, którzy chcą Cię czytać',
    phases: [
      { name: 'Temat', say: 'Najpierw jeden problem i jedna grupa ludzi.', weeks: [
        ['*Jeden problem, jedna grupa', 'Zapytaj 10 osób, z czym walczą', 'Spisz ich słowa'],
        ['*Obietnica w jednym zdaniu', 'Nazwa newslettera', 'Dzień i godzina wysyłki'],
        ['*Wybierz narzędzie do wysyłki', 'Własna domena nadawcy', 'Stopka z danymi firmy'],
        ['*Napisz 3 maile na zapas', 'Jeden szablon', 'Jedno wezwanie do działania'],
      ] },
      { name: 'Magnes', say: 'Potem jedna rzecz do pobrania, która rozwiązuje mały kłopot.', weeks: [
        ['*Jedna strona do pobrania', 'Checklista albo szablon', 'Gotowe w jeden wieczór'],
        ['*Prosta strona zapisu', 'Nagłówek z efektem', 'Jedno pole: e-mail'],
        ['*Zgoda marketingowa zgodna z prawem', 'Podwójne potwierdzenie', 'Polityka prywatności'],
        ['*Mail powitalny', 'Dwa maile po zapisie', 'Test na własnej skrzynce'],
      ] },
      { name: 'Rytm', say: 'Codziennie jeden post z zaproszeniem i newsletter co tydzień.', weeks: [
        ['*Codzienny post z zaproszeniem', 'Link w profilu', 'Trzy formaty treści'],
        ['*Newsletter co tydzień', 'Ten sam dzień i godzina', 'Jeden temat na mail'],
        ['*Pierwsze 100 zapisów', 'Zapytaj, skąd przyszli', 'Podwój najlepszy kanał'],
        ['*Wspólna akcja z kimś z branży', 'Gościnny wpis', 'Polecenie za polecenie'],
        ['*Usuń nieaktywne adresy', 'Sprawdź otwarcia', 'Popraw tytuły maili'],
      ] },
      { name: 'Sprzedaż', say: 'Na końcu pierwsza oferta, wysłana tylko do listy.', weeks: [
        ['*Zapytaj listę, czego chce', 'Ankieta: jedno pytanie', 'Odpisz każdemu'],
        ['*Pierwsza oferta do listy', 'Trzy maile sprzedażowe', 'Jasny termin końca'],
        ['*Policz wynik', 'Zapisy, otwarcia, sprzedaż', 'Plan kolejnych 12 tygodni'],
      ] },
    ],
  },

  w5: {
    weeksWord: 'osiemnaście tygodni',
    title: ['Z USŁUGI', 'ZRÓB PRODUKT'],
    hook: 'To jest gotowy plan na osiemnaście tygodni: jak z usługi zrobić produkt, który sprzedaje się bez Twoich godzin.',
    start: 'Sprzedajesz własny czas',
    goal: 'Produkt, który sprzedaje się bez Twoich godzin',
    phases: [
      { name: 'Wzór', say: 'Najpierw szukasz tego, co powtarzasz u każdego klienta.', weeks: [
        ['*Co powtarzasz u każdego klienta', 'Przejrzyj 10 realizacji', 'Spisz wspólne kroki'],
        ['*10 pytań, które wciąż słyszysz', 'Twoje gotowe odpowiedzi', 'Szablony, których używasz'],
        ['*Jeden wąski problem', 'Dla kogo dokładnie', 'Efekt w jednym zdaniu'],
      ] },
      { name: 'Przedsprzedaż', say: 'Potem sprzedajesz, zanim cokolwiek zbudujesz.', weeks: [
        ['*Strona z ofertą', 'Nagłówek z efektem', 'Cena i data startu'],
        ['*Sprzedaj, zanim zbudujesz', 'Napisz do 30 klientów', 'Post o przedsprzedaży'],
        ['*Cena dla pierwszych kupujących', 'Limit miejsc', 'Zwrot, jeśli nie ruszy'],
        ['*10 zamówień albo zmiana tematu', 'Rozmowa z kupującymi', 'Lista ich oczekiwań'],
      ] },
      { name: 'Wersja pierwsza', say: 'Budujesz najmniejszą wersję, która działa.', weeks: [
        ['*Najmniejsza wersja, która działa', 'Spis treści', 'Wytnij połowę'],
        ['*Nagraj lub napisz całość', 'Jeden moduł dziennie', 'Bez poprawek w trakcie'],
        ['*Szablony i checklisty', 'Przykład krok po kroku', 'Instrukcja na start'],
        ['*Test z 5 osobami', '*Wydaj w terminie', 'Zbierz pierwsze uwagi'],
      ] },
      { name: 'Poprawki', say: 'Poprawiasz według pytań kupujących.', weeks: [
        ['*Popraw według pytań kupujących', 'Najczęstsze pytania', 'Usuń to, czego nie używają'],
        ['*Zbierz 5 opinii', 'Efekty z liczbami', 'Dodaj je na stronę'],
        ['*Podnieś cenę', 'Nowa wersja strony', 'Gwarancja na piśmie'],
      ] },
      { name: 'System', say: 'I ustawiasz automatyczną dostawę i jeden kanał sprzedaży.', weeks: [
        ['*Automatyczna dostawa i faktura', 'Płatność online', 'Mail po zakupie'],
        ['*Kampania do własnej listy', 'Trzy maile', 'Termin końca oferty'],
        ['*Jeden stały kanał sprzedaży', 'Treść raz w tygodniu', 'Link wszędzie, gdzie jesteś'],
        ['*Przegląd co kwartał', 'Przychód bez Twoich godzin', 'Pomysł na drugi produkt'],
      ] },
    ],
  },
}

export const sentences = (p) => [
  p.hook,
  ...p.phases.map((ph) => ph.say),
  p.v2 ? 'W każdym tygodniu jedno zadanie z gwiazdką. To ono przesuwa Cię do celu, reszta to tło.' : 'Zadania z gwiazdką przesuwają cel, szare to tło.',
  'Napisz PLAN w komentarzu, wyślę Ci całość.',
]
export const narration = (p) => sentences(p).join(' ').replace('PLAN', '„plan”')

const AT = {
  w1: [0, 7.93, 15.21, 21.79, 27.34, 32.7, 38.94, 44.96, 51.2, 54.28],
  w2: [0, 8.42, 16.1, 24.11, 31.72, 39.34, 45.58, 48.66],
  w3: [0, 7.46, 14.82, 21.08, 27.41, 35.01, 42.16, 48.4, 51.49],
  w4: [0, 5.92, 8.88, 12.72, 16.72, 20.32, 24.0, 27.04],
  w5: [0, 7.52, 11.2, 14.48, 17.04, 19.52, 23.44, 27.2, 30.32],
}
// on-camera segments: shown full screen from `a` to `b`; clip frames start at `t0`
const TALK = {"w1": [{"a": 2.6, "b": 7.75, "t0": 0, "clip": "h"}, {"a": 21.79, "b": 24.35, "t0": 21.79, "clip": "m"}, {"a": 44.86, "b": 999, "t0": 44.96, "clip": "e"}], "w2": [{"a": 2.26, "b": 8.24, "t0": 0, "clip": "h"}, {"a": 24.11, "b": 27.27, "t0": 24.11, "clip": "m"}, {"a": 39.24, "b": 999, "t0": 39.34, "clip": "e"}], "w3": [{"a": 2.36, "b": 7.28, "t0": 0, "clip": "h"}, {"a": 21.08, "b": 23.96, "t0": 21.08, "clip": "m"}, {"a": 42.06, "b": 999, "t0": 42.16, "clip": "e"}]}
for (const k in AT) { WEEKS[k].at = AT[k]; WEEKS[k].talk = TALK[k] || [] }
