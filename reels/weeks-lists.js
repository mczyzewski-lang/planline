// Full week-by-week content of the three plans shown as Planline-style checklists.
// One array per week: "#…" is the week's name, "*…" a key (starred) task, the rest ordinary tasks.
// The number of tasks differs from week to week on purpose.

export const LISTS = {
  w1: [
    // Oferta
    ['#Jedna usługa', '*Wybierz jedną usługę, którą sprzedajesz', 'Spisz wszystko, za co ktoś Ci już zapłacił', 'Zaznacz 3 zlecenia z najlepszym efektem', 'Skreśl usługi, których nie lubisz robić'],
    ['#Jeden klient', '*Wybierz jeden typ klienta', 'Zadzwoń do 3 byłych klientów', 'Zapytaj, co było problemem przed współpracą', 'Zapisz ich słowa, dosłownie', 'Opisz klienta w jednym zdaniu', 'Lista 10 firm takich jak oni'],
    ['#Cena', '*Ustal cenę za efekt, nie za godzinę', 'Policz minimalną stawkę miesięczną', 'Sprawdź 5 ofert konkurencji'],
    ['#Oferta', '*Spisz ofertę na jednej stronie', 'Nagłówek: efekt dla klienta', 'Trzy kroki współpracy', 'Cena i termin czarno na białym', 'Jeden przycisk kontaktu', 'Opublikuj prostą stronę', 'Popraw profil LinkedIn pod ofertę'],
    // Pierwsi klienci
    ['#Lista firm', '*Lista 50 firm do kontaktu', 'Znajdź osobę decyzyjną w każdej', 'Napisz szablon pierwszej wiadomości', 'Tabela: firma, osoba, status'],
    ['#Znajomi', '*10 rozmów z ludźmi, których znasz', 'Poproś każdego o 2 polecenia'],
    ['#Wiadomości', '*10 wiadomości dziennie', 'Odpowiadaj w ciągu 24 godzin', 'Przypomnij się po 3 dniach', 'Umów 5 rozmów', 'Notatka po każdej rozmowie'],
    ['#Pierwsza sprzedaż', '*Zamknij pierwszą płatną realizację', '*Weź zaliczkę przed startem', 'Umowa na jednej stronie', 'Ustal jeden termin oddania'],
    // Dowody
    ['#Pomiar', '*Zmierz efekt u klienta', 'Zapisz stan „przed”', 'Zrób zdjęcia lub zrzuty ekranu'],
    ['#Opis realizacji', '*Opisz pierwszą realizację', 'Problem, co zrobiłeś, wynik', 'Poproś klienta o opinię', 'Poproś o zgodę na publikację', 'Dodaj opis na stronę'],
    ['#Kolejne realizacje', '*Druga i trzecia realizacja', 'Ten sam schemat opisu'],
    ['#Trzy historie', '*3 opisane realizacje na stronie', 'Opinie z imieniem i firmą', 'Wyślij je do 20 firm z listy', 'Dodaj je do oferty', 'Podnieś cenę o 10%', 'Zapisz, co powtarza się w opiniach'],
    // Proces
    ['#Kroki', '*Spisz kroki realizacji od A do Z', 'Lista pytań na start współpracy', 'Checklista odbioru', 'Zmierz, ile trwa każdy krok'],
    ['#Szablony', '*Szablon oferty i umowy', 'Szablon faktury', 'Automatyczne przypomnienie o płatności', 'Gotowy mail powitalny', 'Folder klienta według jednego wzoru'],
    ['#Rytm', '*Jeden stały termin oddania', 'Raport dla klienta raz w tygodniu'],
    ['#Skrót', '*Skróć realizację o jedną piątą', 'Usuń 3 zbędne kroki', 'Zamień wycenę na gotowy pakiet', 'Zleć jedną powtarzalną czynność'],
    // Stały dopływ
    ['#Jeden kanał', '*Wybierz jeden kanał', 'Sprawdź, gdzie są Twoi klienci', 'Spisz 12 tematów z ich pytań'],
    ['#Publikacje', '*Publikuj raz w tygodniu', 'Odpowiedz na każdy komentarz', 'Poproś 3 klientów o polecenie', 'Dodaj link do oferty w profilu', 'Jedna historia klienta w miesiącu'],
    ['#Newsletter', '*Newsletter do dotychczasowych kontaktów', 'Formularz zapisu na stronie', 'Jeden mail co 2 tygodnie', 'Jedno wezwanie do działania'],
    ['#Liczby', '*5 zapytań tygodniowo', 'Zapisuj, skąd przyszło każde', 'Wytnij kanał bez efektu'],
    // Stabilność
    ['#Pakiet miesięczny', '*Ułóż pakiet miesięczny', 'Zakres i cena na stronie', 'Okres wypowiedzenia', 'Limit klientów naraz'],
    ['#Propozycja', '*Zaproponuj pakiet 5 klientom', 'Rozmowa o planie na rok', 'Umowa na 6 miesięcy', 'Stały dzień rozliczenia', 'Podziękuj tym, którzy odmówili', 'Zapisz powody odmowy'],
    ['#Nowa cena', '*Wyższa cena dla nowych klientów', 'Lista oczekujących'],
    ['#Rezerwa', '*Odłóż rezerwę na 3 miesiące', '*Przegląd liczb w każdy piątek', 'Osobne konto na podatki', 'Plan na kolejne pół roku', 'Zamknij komputer o 15 i świętuj'],
  ],

  w2: [
    // Kto i co
    ['#Idealny klient', '*Opisz idealnego klienta jednym zdaniem', 'Branża i wielkość firmy', 'Kto podejmuje decyzję', 'Kto płaci fakturę', 'Wypisz 5 firm, które pasują idealnie'],
    ['#Problem', '*Nazwij problem, który rozwiązujesz', '5 rozmów o tym problemie', 'Zapisz ich własne słowa'],
    ['#Oferta', '*Zmieść ofertę na jednym ekranie', 'Trzy pakiety cenowe', 'Odpowiedzi na 5 obiekcji', 'Jeden dowód: liczba albo opinia', 'Profil LinkedIn pod ofertę', 'Link do kalendarza rozmów'],
    // Kontakt
    ['#Lista 100 firm', '*Lista 100 firm', 'Imię i stanowisko osoby', 'Jedno zdanie o każdej firmie', 'Sprawdź, czy adres jest służbowy'],
    ['#Wiadomości', '*10 wiadomości dziennie', 'Szablon z jednym pytaniem', 'Bez załączników i cennika', 'Wysyłka rano, przed 9', 'Zapisuj każdą odpowiedź', 'Popraw szablon po 30 wysłanych', 'Podziękuj za każdą odmowę'],
    ['#Przypomnienia', '*Przypomnij się po 3 i 7 dniach', 'Dzwoń, gdy ktoś odpisze'],
    // Rozmowy
    ['#Rozmowy', '*8 rozmów w tygodniu', '*Pytaj, zamiast prezentować', 'Lista 7 stałych pytań', 'Nagraj i odsłuchaj jedną rozmowę'],
    ['#Oferta w 24 h', '*Wyślij ofertę w 24 godziny', 'Notatka po każdej rozmowie', 'Termin decyzji na piśmie'],
    ['#Pilotaż', '*Płatny pilotaż dla 3 firm', 'Jasny zakres i termin', 'Jedna liczba, którą poprawisz', 'Cotygodniowa wiadomość o postępie', 'Faktura przed startem'],
    // Domknięcie
    ['#Raport', '*Pokaż raport z efektu pilotażu', 'Rozmowa o dalszej pracy', 'Propozycja umowy na 6 miesięcy'],
    ['#Polecenia', '*Poproś o polecenie', 'Case study z liczbami', 'Opinia z imieniem i firmą', 'Zapytaj: kogo jeszcze to boli?', 'Wyślij case study do 20 firm z listy', 'Dodaj je do oferty'],
    ['#Powtórka', '*Podwój to, co zadziałało', 'Wytnij to, co nie działa', 'Policz koszt zdobycia klienta', 'Plan na kolejny kwartał'],
  ],

  w3: [
    // Pomysł
    ['#Jedna usługa', '*Wybierz jedną usługę na początek', 'Spisz, co umiesz najlepiej', 'Komu to realnie pomaga'],
    ['#Rozmowy', '*10 rozmów z możliwymi klientami', 'Zapytaj, jak dziś to rozwiązują', 'Zapytaj, ile za to płacą', 'Notuj dokładne słowa', 'Poproś o kontakt do kolejnej osoby'],
    ['#Umowa o pracę', '*Sprawdź swoją umowę o pracę', 'Zakaz konkurencji', 'Okres wypowiedzenia'],
    ['#Oferta', '*Oferta na jednej stronie', 'Cena testowa dla pierwszych 3 osób', 'Stałe godziny po pracy w kalendarzu', 'Osobny e-mail do zleceń', 'Powiedz o planie najbliższym', 'Jeden wolny dzień w tygodniu'],
    // Pierwsze pieniądze
    ['#Znajomi', '*Napisz do 20 znajomych', 'Poproś o polecenie', 'Post o tym, co robisz', 'Odpowiedz każdemu tego samego dnia'],
    ['#Pierwsze zlecenie', '*Weź pierwsze płatne zlecenie', 'Zaliczka na start', 'Umowa o dzieło lub zlecenie'],
    ['#Realizacja', '*Oddaj w terminie', 'Poproś o opinię', 'Spisz, ile godzin to trwało', 'Policz stawkę za godzinę', 'Zapisz, co zrobisz inaczej'],
    ['#Kolejni klienci', '*Drugi i trzeci klient', 'Podnieś cenę'],
    // Poduszka
    ['#Minimum', '*Policz swoje miesięczne minimum', 'Spisz stałe wydatki', 'Zetnij trzy z nich', 'Dolicz składki i podatki', 'Porozmawiaj o liczbach w domu'],
    ['#Osobne konto', '*Osobne konto na poduszkę', 'Stały przelew w dniu wypłaty', 'Cały dochód z firmy idzie tam'],
    ['#Poduszka', '*Cel: 6 miesięcy życia', 'Spłać najdroższe raty', 'Wstrzymaj duże zakupy', 'Sprawdzaj stan konta raz w tygodniu'],
    ['#Próg odejścia', '*Policz próg odejścia', 'Ile zleceń daje minimum', 'Data decyzji w kalendarzu', 'Spisz plan B', 'Sprawdź ubezpieczenie', 'Zapisz, co musi być prawdą, żeby odejść'],
    // Powtarzalność
    ['#Trzech klientów', '*Prowadź 3 klientów równolegle', 'Stały dzień na sprzedaż', 'Szablon oferty'],
    ['#Proces', '*Prosty proces realizacji', 'Checklista na start', 'Raport dla klienta', 'Szablon umowy', 'Jedno miejsce na wszystkie pliki'],
    ['#Stały przychód', '*Pierwsza umowa miesięczna', 'Jeden kanał z zapytaniami', 'Poproś o polecenia', 'Podnieś cenę dla nowych'],
    ['#Połowa pensji', '*Przychód z firmy = połowa pensji', 'Trzy miesiące z rzędu'],
    // Przejście
    ['#Forma działalności', '*Wybierz formę działalności', 'Rozmowa z księgową', 'Konto firmowe', 'Sprawdź ulgi na start', 'Wybierz program do faktur'],
    ['#Data odejścia', '*Ustal datę odejścia', 'Rozmowa z szefem', 'Zapytaj: etat jako pierwszy klient?'],
    ['#Wypowiedzenie', '*Złóż wypowiedzenie', 'Przekaż obowiązki', 'Rozstań się w zgodzie', 'Zabierz kontakty, nie dane firmy'],
    ['#Start', '*Plan na pierwsze 90 dni', '*Pierwszy dzień we własnej firmie', 'Stały rytm tygodnia', 'Dzień na sprzedaż, dzień na papiery', 'Cel przychodu na kwartał', 'Napisz do wszystkich klientów', 'Zrób sobie wolny piątek'],
  ],
}
