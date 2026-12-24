# Zauważone niespójności w planach (do poprawy w dniu 4, test kupującego)

W trzech sprzedawanych planach (plan-etat, plan-firma, plan-b2b) nie wolno zmieniać tytułów, kolejności ani liczby zadań - tylko opisy, kroki i gotowce.

## plan-etat
- T16 „Przychód z firmy = połowa pensji”: opis mówi „to jeden z warunków progu”, a próg z T12 to dwie dowolne liczby. Doprecyzować opis.
- T16 „Trzy miesiące z rzędu”: nie da się odhaczyć w jednym tygodniu; w T16 są najwyżej 2 pełne miesiące danych. Opis ma mówić, jak liczyć i kiedy wrócić do zadania.
- T17: gwiazdka „Wybierz formę działalności” i „Rozmowa z księgową” opisują tę samą rozmowę.
- T8 „Drugi i trzeci klient”: „na tych samych zasadach” kłóci się z wyższą ceną dla trzeciego klienta.

## plan-b2b
- T5: gwiazdka mierzy „50 wysłanych” w tabeli, a kolumna „data wysyłki” powstaje później w tym tygodniu; „Popraw szablon po 30 wysłanych” wypada po 50.
- T7 „8 rozmów w tygodniu”: próg bardzo ambitny; opis powinien dawać wariant minimalny.
- T9-T11: T11 zakłada gotowy „dobry raport” i liczby przed/po, które przy 3-tygodniowym pilotażu mogą nie istnieć.

## plan-case-study
- T1: gwiazdka prosi klientów o zgodę, a sprawdzenie zapisów o poufności jest dopiero zadaniem pomocniczym tego tygodnia.
- T6: gwiazdka łączy dwie czynności (trzecia rozmowa i wysyłka drugiego tekstu).

## plan-zagranica
- T9: gwiazdka to dwie czynności (przypomnienia i 10 nowych wiadomości).
- T2 a T4: oferta powstaje w T2, link do kalendarza w T4; żadne zadanie nie przypomina, żeby dopisać link do oferty.
- T1 a T3: gwiazdka T3 zakłada kontakt z osobą z rynku z zadania pomocniczego T1.

## plan-oferta / plan-abonament
- Sprzeczne rady: oferta T5 „Dwie opcje wystarczą”, abonament T4 zaleca trzy poziomy pakietu. Ujednolicić albo wyjaśnić różnicę.
- plan-oferta: w opisie klienta została forma „Czego próbował wcześniej”.

## plan-podwyzka-cen
- T6 „Ułóż kolejność rozmów”: pierwsza grupa klientów (kluczowi poza największym) nie ma własnej rozmowy i trafia do „pozostałych” w T9.
- T8 „Poinformuj klientów z drugiej grupy” i plan-abonament T7 „Umów rozmowy z 3 pozostałymi”: odsyłają do wcześniejszej wiadomości, brak gotowca na miejscu.
- T10 gwiazdka „3 rozmowy z nowymi klientami” zależy od napływu zapytań.

## Walidator
- Trzy kolejne linie zaczynające się od „- ” w `tpl` dają błąd o myślnikach; listy w gotowcach numerujemy (1. 2. 3.).

## plan-firma (sprzedawany: tylko opisy, kroki, gotowce)
- T8-T12: harmonogram realny tylko dla usług trwających kilka dni (sprzedaż w T8, opis z wynikiem w T10, dwie kolejne realizacje w T11, trzy opisy w T12). Opisy mają dawać wariant dla dłuższych realizacji.
- T16 a T3/T4: „Zamień wycenę na gotowy pakiet” częściowo powtarza cenę za efekt; doprecyzować różnicę.
- T17 a T19/T20: „jeden kanał, odpuść pozostałe”, potem newsletter jako gwiazdka i „Wytnij kanał bez efektu”.
- T1: gwiazdka „Wybierz jedną usługę” przed spisaniem zleceń.
- Tytuły z „Ci”/„Twoi” wielką literą i tytuł w rodzaju męskim „Problem, co zrobiłeś, wynik” - decyzja właściciela, czy wolno poprawić pisownię tytułów w sprzedawanym planie. Gotowce w tym planie mają miejscami formy męskie.

## plan-freelancer-start
- T6: gwiazdka „Napisz do 10 znajomych” przed „Spisz 30 osób”; tabela ofert po wysyłce.
- T8: gwiazdka „Odpowiedz na 5 ogłoszeń” przed założeniem profilu i dołączeniem do grup.
- T12: brak wariantu „nie masz jeszcze zlecenia”.
- T9: „po czterech tygodniach” a w T7 „za dwa tygodnie”.

## plan-polecenia
- T4 a T5: nazwiska z T4 czekają na telefon do T5, a w T5 wchodzi zasada 24 godzin na pierwszy kontakt.
- T4: gwiazdka każe zapisywać nazwiska, tabela poleceń powstaje dopiero trzecim zadaniem tygodnia.
- T9: „Napisz wzór maila z przedstawieniem dwóch osób” pokrywa się z gwiazdką (zostało bez gotowca).

## plan-rozmowy-sprzedazowe
- T4-T8 i T12: gwiazdki wymagają rozmowy sprzedażowej w danym tygodniu; brak wariantu, gdy nie ma zapytań.
- T11: „Odsłuchaj jedną nagraną rozmowę” zależy od pomocniczego zadania z T5 (zgoda na nagranie).
- T8: „Zacznij propozycję od słów klienta” powtarza opis gwiazdki.

## plan-google-lokalnie
- T1 a T2: weryfikacja wizytówki może trwać dłużej niż tydzień; brak zdania, co robić w tym czasie.
- T6 „Włącz wiadomości lub przycisk rezerwacji”: SPRAWDZIĆ, czy czat w Profilu Firmy Google jeszcze istnieje (redaktor pamięta, że wyłączono go w 2024 r.). Nie sprzedawać z nieaktualną funkcją.
- T8: gwiazdka wpisuje frazy w nagłówki przed zadaniem, które sprawdza, jak ludzie naprawdę szukają.
- T10 „Ustaw automatyczny SMS po nieodebranym połączeniu”: tytuł obiecuje więcej niż opis.

## Wspólne (decyzja właściciela)
- Formy rodzaju w gotowcach pisanych w pierwszej osobie: tam, gdzie się dało, są neutralne; miejscami zostały męskie („pytałeś”, „pomyślałem”).

## plan-cold-mail
- T2 a T3: 100 imiennych adresów zbierane przed rozmową z prawnikiem o tym, skąd wolno je brać. Odwrócić akcenty w opisach (T2: same firmy) albo kolejność.
- Follow-upy (T4-T6, T8, T10) nie przewidują odpowiedzi prawnika „nie wolno”.
- T6: wariant awaryjny gwiazdki dubluje zadanie „Napisz do 20 następnych firm”.
- T3: „bez linków w treści”, a stopka zawiera adres strony.

## plan-linkedin
- T3 i T6: 20 zaproszeń z notką; bezpłatne konto ogranicza liczbę notek w miesiącu (sprawdzić aktualny limit i dopisać wariant).

## plan-konsultacje
- Opinie z sesji próbnych (T2) zbierane dopiero w T5; szablon notatki po sesji powstaje w T9, a notatki pisze się od T2.
- Gwiazdki T7 i T9 zależą od tego, czy ktoś się zapisał.

