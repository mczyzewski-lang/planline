# Brief: gotowe plany Planline (treść po polsku)

Planline (planline.com) to mobilny planer tygodnia. Metoda: jeden główny cel, a w każdym tygodniu
jedno zadanie "North Star" (gwiazdka) - to, które naprawdę przesuwa cel. Reszta zadań tygodnia mu pomaga.
Sprzedajemy "gotowe plany": kupujesz za 19 zł, plan od razu ląduje w kalendarzu Planline jako zadania
rozłożone tydzień po tygodniu. Klient: solo przedsiębiorca / freelancer / ekspert w Polsce (jednoosobowa
działalność, usługi), ewentualnie osoba na etacie, która chce zacząć własną działalność. Ma mało czasu,
dużo pomysłów, nie wie, co robić w jakiej kolejności.

Twoje zadanie: dla każdego przydzielonego planu napisać DWA pliki JSON w repo /home/user/planline:

- `src/shop/plans/<id>.json` - plan + treść strony sprzedażowej
- `src/shop/ads/<id>.json` - treści reklam Meta (Facebook/Instagram) do tego planu

Po zapisaniu uruchom `cd /home/user/planline && node scripts/plans.mjs <id>` i poprawiaj, aż wypisze OK.
Nie dotykaj żadnych innych plików. Nie rób commitów. Nie uruchamiaj builda.

## Plik planu: `src/shop/plans/<id>.json`

```json
{
  "id": "plan-linkedin",
  "path": "/plan-linkedin",
  "order": 100,
  "category": "Klienci",
  "title": "Klienci z LinkedIn",
  "productName": "Gotowy plan: klienci z LinkedIn (12 tygodni)",
  "head": "Klienci",
  "em": "z LinkedIn",
  "start": "Masz profil, ale nikt się nie odzywa",
  "goal": "Regularne rozmowy z klientami z LinkedIn",
  "lead": "1-2 zdania pod nagłówkiem: dla kogo, co konkretnie robi przez 12 tygodni i z czym kończy. Bez obietnic zarobku.",
  "pains": ["3 krótkie zdania: sytuacja klienta dziś, jego słowami"],
  "outcomes": ["4 konkretne rzeczy, które klient MA po przejściu planu (rzeczy zrobione, nie obiecane wyniki)"],
  "forWho": ["3 zdania: dla kogo to jest"],
  "notFor": ["2 zdania: dla kogo to nie jest (uczciwie)"],
  "faq": [{ "q": "pytanie", "a": "odpowiedź" }],
  "note": "Zastrzeżenie: plan to lista kroków, nie porada prawna/podatkowa/finansowa ani gwarancja wyniku. Dopasuj do tematu.",
  "phases": [{ "name": "Fundament", "weeks": 3 }],
  "weeks": [
    {
      "name": "Profil pod klienta",
      "tasks": [
        { "t": "Przepisz nagłówek profilu pod jednego klienta", "star": true, "d": "Napisz, komu pomagasz i w czym, jednym zdaniem. Bez listy stanowisk. Sprawdź na telefonie, czy mieści się w dwóch linijkach." },
        { "t": "Zrób zdjęcie profilowe przy oknie", "d": "Twarz wypełnia większość kadru, jednolite tło, światło dzienne. Wystarczy telefon i 10 minut." }
      ]
    }
  ]
}
```

Wymagania (pilnuje ich skrypt, limity znaków w nawiasach):

- `id` = nazwa pliku; `path` = podany w przydziale; `order` = podany w przydziale.
- `category`: jedna z: "Start", "Klienci", "Oferta i ceny", "Marketing", "Produkty", "Firma", "Skupienie".
- `title` (8-60), `productName` (10-90, wzór: "Gotowy plan: <tytuł małą literą> (N tygodni)"; uwaga na odmianę: 12 tygodni, 24 tygodnie).
- `head` + `em` (po 3-40): nagłówek strony w dwóch częściach, czytane razem dają obietnicę. `em` jest wyróżnione kolorem.
- `start` (10-80): punkt wyjścia klienta, zdanie w 2. osobie. `goal` (10-90): cel, z którym kończy - trafi do aplikacji jako "główny cel".
- `lead` (60-260), `pains` 3x(30-140), `outcomes` 4x(25-140), `forWho` 3x(25-140), `notFor` 2x(25-140), `faq` 4-5 pozycji (q 10-110, a 40-420), `note` (40-320).
- `phases`: 3-5 etapów, suma `weeks` = liczba tygodni. Nowe plany mają dokładnie 12 tygodni, chyba że przydział mówi inaczej.
- Każdy tydzień: `name` (3-40) i 4-6 zadań (skrypt dopuszcza 3-8). PIERWSZE zadanie tygodnia ma `"star": true` i jest zadaniem North Star:
  jedno, które naprawdę przesuwa cel w tym tygodniu. Pozostałe zadania NIE mają pola star.
- Zadanie: `t` (6-70) tytuł zaczynający się od czasownika w trybie rozkazującym albo rzeczownika-wyniku, konkretny, do odhaczenia;
  `d` (60-300) opis: jak to zrobić, po czym poznać, że gotowe, ewentualnie ile to trwa albo typowy błąd. 1-3 zdania.
- Tytuły zadań w jednym planie nie mogą się powtarzać.

Jakość planu (to jest produkt, za który ktoś płaci):

- Kolejność ma sens: najpierw decyzje i fundament, potem działanie z rynkiem, potem powtarzalność. Każdy tydzień buduje na poprzednim.
- Zadania mają być wykonalne obok normalnej pracy: 2-5 godzin łącznie w tygodniu. Jedno zadanie = jedno posiedzenie.
- Konkret zamiast ogólników: liczby (5 rozmów, 20 wiadomości, 1 strona), nazwy narzędzi tylko popularnych i neutralnie, polskie realia (ZUS, faktury, KSeF, CEIDG tylko tam, gdzie pasuje i bez udzielania porad prawnych).
- Zadanie North Star to zwykle rozmowa, wysyłka, publikacja, decyzja albo sprzedaż - coś, co przesuwa cel klienta; AI może w tym pomóc, ale o kierunku i priorytecie decyduje człowiek. Zadania pomocnicze to przygotowanie.
- Opisy piszemy na "ty", prosto, bez żargonu i bez anglicyzmów, gdy jest polskie słowo.

## Spojrzenie Alexa Hormoziego (oferta) i eksperta CRO (strona) - zastosuj przy pisaniu

Hormozi - wartość = (wymarzony wynik x wiara, że się uda) / (czas x wysiłek):
- `head`/`em` i `goal` nazywają wymarzony wynik konkretnie, ale uczciwie (to, co klient zrobi i będzie miał, nie kwoty zarobku).
- `outcomes` zwiększają wiarę: namacalne rzeczy gotowe po planie ("lista 100 firm", "oferta na jednej stronie", "5 odbytych rozmów").
- `lead` i `pains` skracają czas i wysiłek w głowie klienta: "nie zgadujesz, co robić w tym tygodniu".
- Nazwa planu ma być konkretna i mówić o wyniku, nie o temacie.

CRO:
- Jedna myśl na zdanie. Najważniejsze słowa na początku. Zero pustych przymiotników ("kompleksowy", "innowacyjny", "skuteczny").
- `pains` słowami klienta - ma pomyśleć "to o mnie".
- `faq` rozbraja realne obiekcje: "nie mam czasu", "czy to dla mojej branży", "czym to się różni od darmowej checklisty/ChatGPT", "co jeśli wypadnę z rytmu", "co dokładnie dostaję". W odpowiedziach fakty o produkcie:
  jednorazowo 19 zł, plan od razu w Planline jako zadania w kalendarzu, start w najbliższy poniedziałek, zadania można przesuwać, okres próbny Planline 14 dni bez karty.
  Nie pisz o zwrotach, gwarancjach ani rabatach.
- `notFor` buduje zaufanie - bądź szczery.

## Plik reklam: `src/shop/ads/<id>.json`

```json
{
  "audience": "Do kogo kierować: 1-2 zdania (zainteresowania/sytuacja, nie cechy osobiste).",
  "hooks": [
    { "angle": "Problem", "text": "Pierwsze zdanie reklamy / tekst na pierwszej klatce wideo." }
  ],
  "ads": [
    { "angle": "Problem", "primary": "Tekst główny reklamy, 3-6 krótkich akapitów oddzielonych \n\n.", "headline": "Nagłówek pod grafiką", "description": "Opis linku", "cta": "Dowiedz się więcej" }
  ],
  "video": [
    { "shot": "Co widać w ujęciu (2-4 sekundy).", "line": "Co mówi lektor albo napis; może być pusty." }
  ]
}
```

- `audience` (30-300).
- `hooks`: 8 pozycji, każda inny kąt (`angle` 3-30 znaków, np. "Problem", "Pytanie", "Liczba", "Kontrariański", "AI wykona, ty decydujesz",
  "Historia", "Lista", "Koszt zwłoki", "Tożsamość", "Prosto z mostu"); `text` (15-130). Hooki mają się od siebie wyraźnie różnić - nie parafrazy.
  Co najmniej jeden hook na kąt "AI wykona wiele zadań, ale nie zdecyduje za ciebie, co jest ważne" i jeden na "North Star: jedno zadanie w tygodniu".
- `ads`: dokładnie 3 pełne reklamy, każda innym kątem; `primary` (150-900), `headline` (10-40), `description` (10-60), `cta` (3-25; jedno z: "Dowiedz się więcej", "Kup teraz", "Zobacz plan").
  W `primary` pojawia się cena (19 zł, jednorazowo) i co klient dostaje (liczba tygodni, plan w kalendarzu).
- `video`: 4-7 ujęć krótkiego filmu reklamowego 15-20 s w stylu kinowym (ludzie przy pracy, kawiarnia, biurko, telefon z Planline); `shot` (10-160), `line` (0-160).

Zasady reklam (polityka Meta i nasza):
- Żadnych obietnic zarobku, liczb klientów, "gwarantowane", "w 30 dni zarobisz". Żadnych zmyślonych opinii, liczb użytkowników, "tysiące osób", fałszywej pilności ("tylko dziś").
- Nie przypisuj odbiorcy cech osobistych wprost ("Jesteś zadłużony?", "Masz ADHD?"). Mów o sytuacji: "Kiedy lista zadań rośnie szybciej, niż ją odhaczasz...".
- Nie udawaj eksperta ani założyciela. Nie wspominaj konkurencji z nazwy.

## Styl (bardzo ważne)

- Tylko krótki myślnik "-" (zwykły minus). NIGDY "—" ani "–". Najlepiej w ogóle unikaj myślników w środku zdania: użyj kropki albo dwukropka.
- Bez wyliczanek "trzy rzeczy z rzędu", bez "nie X, tylko Y" w co drugim zdaniu, bez "Wyobraź sobie", bez "W dzisiejszych czasach", bez emoji, bez wykrzykników.
- Polskie cudzysłowy „ ” jeśli potrzebne. W JSON pamiętaj o poprawnym cytowaniu; nie używaj znaku " wewnątrz tekstu.
- Poprawna polszczyzna, odmiana, znaki diakrytyczne. Zwroty na "ty" małą literą.
- Każdy plan ma brzmieć jak napisany przez praktyka tej dziedziny, nie jak szablon. Nie kopiuj zdań między planami.

## Na koniec

Odpowiedz krótko: lista zapisanych id, wynik walidacji dla każdego, i 1-2 zdania o tym, czego nie byłeś pewien.
