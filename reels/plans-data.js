// Ten "plan" reels: a business plan shown as a diagram, week by week.
// Each phase has three tasks; `star` marks the one that moves the goal.
// `say` is the narrator's line for the phase; `at` (seconds) is filled in
// per sentence once the voiceover exists: [hook, phase1..6, stars, cta, end].

const M = (n) => `Miesiąc ${n}`
const W2 = (n) => `Tydzień ${2 * n - 1}–${2 * n}`
const W = (n) => `Tydzień ${n}`
const SAYM = ['Miesiąc pierwszy:', 'Drugi:', 'Trzeci:', 'Czwarty:', 'Piąty:', 'Szósty:']
const SAYW2 = ['Tygodnie jeden i dwa:', 'Trzy i cztery:', 'Pięć i sześć:', 'Siedem i osiem:', 'Dziewięć i dziesięć:', 'Jedenaście i dwanaście:']
const SAYW = ['Tydzień pierwszy:', 'Drugi:', 'Trzeci:', 'Czwarty:', 'Piąty:', 'Szósty:']

const OUTRO = ['Gwiazdki to zadania, które przesuwają cel. Reszta to tło.', 'Napisz PLAN w komentarzu, wyślę Ci całość.']

export const PLANS = {
  p1: {
    kicker: 'Plan na 6 miesięcy', title: ['Jak zarabiać', 'na firmie usługowej'], unit: M, lead: SAYM,
    hook: 'To jest sześciomiesięczny plan, jak zarabiać na firmie usługowej.',
    start: 'Umiesz coś, za co ludzie płacą', goal: 'Stali klienci i przewidywalny przychód',
    phases: [
      { name: 'Oferta', say: 'jedna usługa dla jednego typu klienta.', tasks: ['Jedna usługa, jeden typ klienta', 'Cena za efekt, nie za godzinę', 'Prosta strona z ofertą'] },
      { name: 'Pierwsi klienci', say: 'dwadzieścia rozmów z ludźmi, których już znasz.', tasks: ['20 rozmów z ludźmi, których znasz', 'Lista 50 firm do kontaktu', 'Profil LinkedIn pod ofertę'] },
      { name: 'Dowody', say: 'trzy realizacje z opisanym efektem.', tasks: ['3 realizacje z opisanym efektem', 'Prośba o opinię po zleceniu', 'Case study na stronie'] },
      { name: 'Proces', say: 'powtarzalny proces realizacji.', tasks: ['Powtarzalny proces realizacji', 'Szablony ofert i umów', 'Zaliczka przed startem'] },
      { name: 'Stały dopływ', say: 'jeden kanał, co tydzień.', tasks: ['Jeden kanał, co tydzień', 'Prośby o polecenia', 'Newsletter do kontaktów'] },
      { name: 'Stabilność', say: 'umowy miesięczne zamiast jednorazowych zleceń.', tasks: ['Umowy miesięczne, nie jednorazowe', 'Wyższa cena dla nowych klientów', 'Rezerwa na 3 miesiące'] },
    ],
  },
  p2: {
    kicker: 'Plan na 12 tygodni', title: ['Pierwsi klienci', 'B2B'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak zdobyć pierwszych klientów B2B.',
    start: 'Masz usługę, nie masz klientów', goal: 'Pierwsze płatne współprace i polecenia',
    phases: [
      { name: 'Kto', say: 'opisz idealnego klienta.', tasks: ['Idealny klient na jednej stronie', 'Lista 100 firm', 'Problem, który rozwiązujesz'] },
      { name: 'Oferta', say: 'oferta na jeden ekran.', tasks: ['Oferta na jeden ekran', 'Trzy pakiety cenowe', 'Odpowiedzi na 5 obiekcji'] },
      { name: 'Kontakt', say: 'dziesięć wiadomości dziennie.', tasks: ['10 wiadomości dziennie', 'Przypomnienie po 3 i 7 dniach', 'Tabela wszystkich rozmów'] },
      { name: 'Rozmowy', say: 'rozmowy, w których pytasz, a nie prezentujesz.', tasks: ['Pytaj, zamiast prezentować', 'Notatka po każdej rozmowie', 'Oferta w 24 godziny'] },
      { name: 'Pilotaż', say: 'płatny pilotaż dla trzech firm.', tasks: ['Płatny pilotaż dla 3 firm', 'Jasny zakres i termin', 'Raport co tydzień'] },
      { name: 'Powtórka', say: 'prośba o polecenie.', tasks: ['Prośba o polecenie po pilotażu', 'Case study z liczbami klienta', 'Podwój to, co zadziałało'] },
    ],
  },
  p3: {
    kicker: 'Plan na 12 tygodni', title: ['Podnieś ceny', 'i nie strać klientów'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak podnieść ceny i nie stracić klientów.',
    start: 'Pracujesz dużo, zostaje mało', goal: 'Wyższe ceny, ci sami dobrzy klienci',
    phases: [
      { name: 'Liczby', say: 'policz swoją realną stawkę.', tasks: ['Policz realną stawkę za godzinę', 'Rentowność każdego klienta', 'Ceny na rynku'] },
      { name: 'Wartość', say: 'spisz efekty, które dajesz klientom.', tasks: ['Spisz efekty, które dajesz', 'Zbierz opinie i liczby', 'Co możesz dodać małym kosztem'] },
      { name: 'Nowy cennik', say: 'nowy cennik, tylko dla nowych klientów.', tasks: ['Nowy cennik dla nowych klientów', 'Trzy pakiety zamiast wyceny', 'Minimalna wartość zlecenia'] },
      { name: 'Test', say: 'pięć ofert w nowej cenie.', tasks: ['5 ofert w nowej cenie', 'Zapisuj reakcje klientów', 'Popraw argumenty'] },
      { name: 'Obecni klienci', say: 'zapowiedz podwyżkę obecnym klientom, z wyprzedzeniem.', tasks: ['Zapowiedz podwyżkę 30 dni wcześniej', 'Stara cena przy umowie rocznej', 'Rozmowa, nie sam e-mail'] },
      { name: 'Porządek', say: 'pożegnaj zlecenia, które się nie opłacają.', tasks: ['Pożegnaj nierentowne zlecenia', 'Przegląd cen co pół roku', 'Zasady rabatów na piśmie'] },
    ],
  },
  p4: {
    kicker: 'Plan na 6 miesięcy', title: ['Z etatu', 'na własną firmę'], unit: M, lead: SAYM,
    hook: 'To jest sześciomiesięczny plan, jak przejść z etatu na własną firmę.',
    start: 'Etat i pomysł w głowie', goal: 'Własna firma z klientami od pierwszego dnia',
    phases: [
      { name: 'Pomysł', say: 'jedna usługa, którą sprzedasz po godzinach.', tasks: ['Jedna usługa po godzinach', '10 rozmów z możliwymi klientami', 'Sprawdź umowę: zakaz konkurencji'] },
      { name: 'Pierwsze pieniądze', say: 'pierwsze płatne zlecenie.', tasks: ['Pierwsze płatne zlecenie', 'Cena testowa na start', 'Opinia od klienta'] },
      { name: 'Poduszka', say: 'poduszka finansowa na pół roku.', tasks: ['Poduszka na 6 miesięcy życia', 'Policz swoje minimum miesięczne', 'Zetnij stałe wydatki'] },
      { name: 'Powtarzalność', say: 'trzech klientów równolegle.', tasks: ['3 klientów równolegle', 'Stałe godziny na firmę', 'Prosty proces realizacji'] },
      { name: 'Formalności', say: 'forma działalności, ustalona z księgową.', tasks: ['Forma działalności z księgową', 'Konto firmowe', 'Wzory umów i faktur'] },
      { name: 'Przejście', say: 'próg przychodu i data odejścia.', tasks: ['Próg przychodu i data odejścia', 'Rozmowa z pracodawcą', 'Plan na pierwsze 90 dni'] },
    ],
  },
  p5: {
    kicker: 'Plan na 6 tygodni', title: ['Strona, która', 'sprzedaje usługę'], unit: W, lead: SAYW,
    hook: 'To jest sześciotygodniowy plan na stronę, która sprzedaje Twoją usługę.',
    start: 'Strona jest, zapytań nie ma', goal: 'Strona, z której przychodzą zapytania',
    phases: [
      { name: 'Klient', say: 'pięć rozmów z klientami.', tasks: ['5 rozmów: jak klienci nazywają problem', 'Jedna grupa docelowa', 'Jedno działanie na stronie'] },
      { name: 'Oferta', say: 'nagłówek z efektem dla klienta.', tasks: ['Nagłówek: efekt w jednym zdaniu', 'Co dokładnie dostaje klient', 'Cena albo widełki'] },
      { name: 'Dowody', say: 'trzy realizacje z efektem.', tasks: ['3 realizacje z efektem', 'Opinie z imieniem i firmą', 'Odpowiedzi na obiekcje'] },
      { name: 'Budowa', say: 'jedna strona i jeden przycisk.', tasks: ['Jedna strona, jeden przycisk', 'Najpierw wersja na telefon', 'Formularz z 3 polami'] },
      { name: 'Ruch', say: 'link w każdym profilu i w stopce maila.', tasks: ['Link w każdym profilu i stopce', '3 posty w tygodniu', 'Wiadomość do dawnych klientów'] },
      { name: 'Pomiar', say: 'licz zapytania, a nie wejścia.', tasks: ['Licz zapytania, nie wejścia', 'Zmieniaj jedną rzecz naraz', 'Pytaj, skąd przyszedł klient'] },
    ],
  },
  p6: {
    kicker: 'Plan na 12 tygodni', title: ['Pierwszy pracownik', 'i delegowanie'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak zatrudnić pierwszą osobę i zacząć delegować.',
    start: 'Wszystko robisz sam', goal: 'Firma działa, gdy Ciebie nie ma',
    phases: [
      { name: 'Lista', say: 'spisz wszystko, co robisz przez tydzień.', tasks: ['Spisz wszystko, co robisz w tydzień', 'Oznacz, co musi zostać Twoje', 'Policz, ile wart jest Twój czas'] },
      { name: 'Proces', say: 'nagraj, jak wykonujesz trzy zadania.', tasks: ['Nagraj, jak robisz 3 zadania', 'Checklisty krok po kroku', 'Co znaczy „zrobione”'] },
      { name: 'Rola', say: 'opisz rolę wynikiem, a nie listą obowiązków.', tasks: ['Rola opisana wynikiem', 'Budżet na 6 miesięcy', 'Forma współpracy'] },
      { name: 'Rekrutacja', say: 'płatne zadanie próbne.', tasks: ['Płatne zadanie próbne', 'Trzy rozmowy', 'Sprawdzone referencje'] },
      { name: 'Wdrożenie', say: 'plan pierwszych trzydziestu dni.', tasks: ['Plan pierwszych 30 dni', 'Codzienne 15 minut', 'Dostępy i narzędzia'] },
      { name: 'Oddanie', say: 'oddaj odpowiedzialność, nie tylko zadania.', tasks: ['Oddaj odpowiedzialność, nie zadania', 'Przegląd raz w tygodniu', 'Co delegować dalej'] },
    ],
  },
  p7: {
    kicker: 'Plan na 12 tygodni', title: ['Baza e-mail', 'od zera'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak zbudować bazę e-mail od zera.',
    start: 'Obserwujący są, kontaktów brak', goal: 'Własna lista ludzi, którzy chcą Cię czytać',
    phases: [
      { name: 'Temat', say: 'jeden problem i jedna grupa ludzi.', tasks: ['Jeden problem, jedna grupa', 'Obietnica w jednym zdaniu', 'Rytm, który utrzymasz'] },
      { name: 'Magnes', say: 'jedna strona do pobrania.', tasks: ['Jedna strona do pobrania', 'Prosta strona zapisu', 'Zgoda marketingowa zgodna z prawem'] },
      { name: 'Treści', say: 'codzienny post z zaproszeniem do zapisu.', tasks: ['Codzienny post z zaproszeniem', 'Trzy formaty treści', 'Bank tematów'] },
      { name: 'Rytm', say: 'newsletter co tydzień, w ten sam dzień.', tasks: ['Newsletter co tydzień, ten sam dzień', 'Jeden szablon', 'Jedno wezwanie do działania'] },
      { name: 'Wzrost', say: 'współpraca z trzema twórcami.', tasks: ['Współpraca z 3 twórcami', 'Polecenia od czytelników', 'Powtórz najlepszy post'] },
      { name: 'Sprzedaż', say: 'pierwsza oferta do listy.', tasks: ['Pierwsza oferta do listy', 'Ankieta: czego potrzebują', 'Usuń nieaktywne adresy'] },
    ],
  },
  p8: {
    kicker: 'Plan na 12 tygodni', title: ['Z usługi', 'zrób produkt'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak z usługi zrobić produkt.',
    start: 'Sprzedajesz własny czas', goal: 'Produkt, który sprzedaje się bez Twoich godzin',
    phases: [
      { name: 'Wzór', say: 'znajdź to, co powtarzasz u każdego klienta.', tasks: ['Co powtarzasz u każdego klienta', '10 pytań, które wciąż słyszysz', 'Jeden wąski problem'] },
      { name: 'Przedsprzedaż', say: 'sprzedaj, zanim zbudujesz.', tasks: ['Sprzedaj, zanim zbudujesz', 'Strona z ofertą', 'Cena dla pierwszych kupujących'] },
      { name: 'Wersja pierwsza', say: 'najmniejsza wersja, która daje efekt.', tasks: ['Najmniejsza wersja, która działa', 'Szablony zamiast wykładów', 'Test z 5 osobami'] },
      { name: 'Poprawki', say: 'poprawki według pytań kupujących.', tasks: ['Popraw według pytań kupujących', 'Zbierz opinie', 'Najczęstsze pytania'] },
      { name: 'Sprzedaż', say: 'kampania do własnej listy.', tasks: ['Kampania do własnej listy', 'Pokaz na żywo', 'Oferta z prawdziwym terminem'] },
      { name: 'System', say: 'automatyczna dostawa i faktura.', tasks: ['Automatyczna dostawa i faktura', 'Ścieżka: treść, zapis, oferta', 'Przegląd co kwartał'] },
    ],
  },
  p9: {
    kicker: 'Plan na 12 tygodni', title: ['Stałe umowy', 'zamiast zleceń'], unit: W2, lead: SAYW2,
    hook: 'To jest dwunastotygodniowy plan, jak zamienić jednorazowe zlecenia na stałe umowy.',
    start: 'Co miesiąc zaczynasz od zera', goal: 'Stały przychód, zanim zacznie się miesiąc',
    phases: [
      { name: 'Analiza', say: 'sprawdź, co klienci kupują ponownie.', tasks: ['Co klienci kupują ponownie', 'Którzy klienci wracają', 'Jak długo trwa współpraca'] },
      { name: 'Pakiet', say: 'abonament: stały zakres i stała cena.', tasks: ['Abonament: stały zakres i cena', 'Trzy poziomy', 'Co jest poza pakietem'] },
      { name: 'Obecni klienci', say: 'propozycja dla pięciu obecnych klientów.', tasks: ['Propozycja dla 5 obecnych klientów', 'Lepsza cena za 6 miesięcy', 'Umowa na jednej stronie'] },
      { name: 'Dostawa', say: 'stały rytm: plan, realizacja, raport.', tasks: ['Rytm: plan, realizacja, raport', 'Stały dzień dla klienta', 'Szablon raportu'] },
      { name: 'Nowi klienci', say: 'projekt startowy, a potem abonament.', tasks: ['Projekt startowy, potem abonament', 'Strona z ofertą', 'Case study'] },
      { name: 'Utrzymanie', say: 'rozmowa o efektach raz na kwartał.', tasks: ['Rozmowa o efektach co kwartał', 'Sygnały, że klient odchodzi', 'Podwyżka raz w roku'] },
    ],
  },
  p10: {
    kicker: 'Plan na 6 tygodni', title: ['Porządek', 'w finansach firmy'], unit: W, lead: SAYW,
    hook: 'To jest sześciotygodniowy plan na porządek w finansach małej firmy.',
    start: 'Nie wiesz, ile naprawdę zarabiasz', goal: 'Spokój: wiesz, ile masz i ile możesz wydać',
    phases: [
      { name: 'Obraz', say: 'spisz przychody i koszty z trzech miesięcy.', tasks: ['Przychody i koszty z 3 miesięcy', 'Osobne konto firmowe', 'Lista wszystkich subskrypcji'] },
      { name: 'Podatki', say: 'osobne konto na podatki i składki.', tasks: ['Osobne konto na podatki i składki', 'Stały procent z każdej wpłaty', 'Terminy w kalendarzu'] },
      { name: 'Należności', say: 'faktura w dniu zakończenia pracy.', tasks: ['Faktura w dniu zakończenia pracy', 'Przypomnienia o płatności', 'Zaliczki przed startem'] },
      { name: 'Koszty', say: 'wytnij trzy koszty, które nic nie dają.', tasks: ['Wytnij 3 koszty, które nic nie dają', 'Negocjuj największy koszt', 'Limit na narzędzia'] },
      { name: 'Rezerwa', say: 'rezerwa na trzy miesiące kosztów.', tasks: ['Rezerwa na 3 miesiące kosztów', 'Stały przelew co tydzień', 'Osobne konto na rezerwę'] },
      { name: 'Rytm', say: 'dwadzieścia minut z liczbami w każdy piątek.', tasks: ['20 minut z liczbami w piątek', 'Jedna tabela', 'Spotkanie z księgową co kwartał'] },
    ],
  },
}

export const sentences = (p) => [p.hook, ...p.phases.map((ph, i) => `${p.lead[i]} ${ph.say}`), ...OUTRO]
export const narration = (p) => sentences(p).join(' ')

// Sentence start times (s) from the voiceover: hook, six phases, stars, cta, end.
const AT = {
  p1: [0, 4.32, 8.64, 12.16, 15.6, 18.64, 21.28, 25.28, 29.68, 32.72],
  p2: [0, 4.8, 8.56, 11.76, 14.88, 19.28, 22.92, 26.32, 30.64, 33.6],
  p3: [0, 5.2, 9.2, 13.12, 17.48, 20.96, 26.0, 30.8, 35.12, 38.0],
  p4: [0, 4.56, 8.64, 11.28, 14.24, 17.04, 20.56, 24.0, 28.32, 31.36],
  p5: [0, 4.56, 7.6, 10.56, 13.36, 16.48, 20.08, 23.28, 27.6, 30.64],
  p6: [0, 5.84, 10.4, 14.64, 19.52, 22.72, 26.48, 31.44, 35.84, 39.04],
  p7: [0, 4.72, 9.28, 12.48, 16.64, 20.64, 24.28, 28.04, 32.24, 35.36],
  p8: [0, 4.4, 9.28, 12.88, 16.84, 20.64, 24.08, 28.16, 32.4, 35.44],
  p9: [0, 5.6, 10.08, 14.56, 18.8, 23.52, 27.68, 32.0, 36.4, 39.6],
  p10: [0, 4.48, 8.8, 12.4, 15.52, 19.36, 22.64, 26.48, 30.9, 33.84],
}
for (const k in AT) PLANS[k].at = AT[k]
