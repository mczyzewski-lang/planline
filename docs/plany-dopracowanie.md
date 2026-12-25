# Dopracowanie 30 gotowych planów - plan pracy dzień po dniu

Cel: klient, który zapłacił 19 zł, ma powiedzieć „ten plan jest faktycznie super”.
Pliki: `src/shop/plans/<id>.json` (plan i strona), `src/shop/ads/<id>.json` (reklamy), walidacja i katalog: `node scripts/plans.mjs`.
Zasady pisania: `docs/plany-brief.md`. Zasady przeglądu logiki: `docs/plany-przeglad-logiki.md`.

Stałe zasady:
- Przekaz o AI: AI wykona wiele zadań (maila, ofertę, nawet rozmowę), ale nie zdecyduje za ciebie, co jest ważne i do czego zmierzasz. Nie pisać „AI nie zadzwoni do klienta”.
- Plany `plan-etat`, `plan-firma`, `plan-b2b` były już sprzedawane: nie zmieniać tytułów zadań, ich kolejności, liczby ani gwiazdek.
- Bez obietnic zarobku, zmyślonych opinii i liczb, fałszywej pilności, gwarancji i zwrotów. Tylko krótki myślnik.
- Generowanie wideo i obrazów kosztuje kredyty: bez zgody właściciela nie generować. Reklam nie uruchamiać.
- Po każdym dniu: `node scripts/plans.mjs`, `npm run build`, `npx vitest run`, commit, push na gałąź roboczą, dopisanie wpisu w dzienniku poniżej.

## Kolejka

1. **Dzień 1** - przegląd logiki tydzień po tygodniu (gwiazdka wykonalna jako pierwsza), poprawka przekazu o AI we wszystkich planach i reklamach, przejście „oferta” (Hormozi: nazwa, obietnica, wyniki), przejście CRO (bóle, FAQ, dla kogo, nagłówki reklam).
2. **Dzień 2** - głębia zadań, plany 1-15 wg katalogu: do każdego zadania North Star lista 2-5 kroków (pole `steps`, w aplikacji jako lista kontrolna zadania), a tam, gdzie to pomaga, gotowiec do skopiowania (pole `tpl`: wzór wiadomości, skrypt rozmowy, szkielet oferty). Wymaga rozszerzenia formatu, walidatora, `planTasks`, podglądu /demo i sekcji „Zajrzyj do środka”.
3. **Dzień 3** - to samo dla planów 16-30.
4. **Dzień 4** - test kupującego: niezależny recenzent w roli sceptycznego klienta ocenia każdy plan 1-10 (konkret, kolejność, wykonalność w 2-5 h tygodniowo, czy pierwszy tydzień daje szybki efekt). Wszystko poniżej 8 do poprawy. Tydzień 1 każdego planu ma dawać widoczny wynik w 7 dni.
5. **Dzień 5** - korekta językowa całości (polszczyzna, odmiana, powtórzenia między planami), spójność liczb na stronach i w reklamach, zgodność reklam z zasadami Meta, przegląd stron na telefonie i komputerze (zrzuty wszystkich 30).
6. **Dzień 6** - raport dla właściciela: co zmienione, co wymaga jego decyzji, lista planów od najmocniejszego do najsłabszego. Po raporcie wyłączyć zaplanowane zadanie.

## Dziennik

### 2026-12-23 - dzień 1 (ukończony)
- Logika tygodni we wszystkich 30 planach: gwiazdka wykonalna w poniedziałek, przygotowanie przeniesione tydzień wcześniej. W trzech sprzedawanych planach zmienione tylko opisy.
- Oferta i CRO we wszystkich 30: nagłówki nazywają policzalny wynik, `outcomes` zgodne z zadaniami, FAQ na obiekcje, 9-10 hooków. Instrukcja: `docs/plany-przeglad-oferta-cro.md`.
- Nowy przekaz o AI na stronach, w reklamach, w filmie powitalnym i w briefie.
- Kod: plan startuje zawsze od poniedziałku (kupiony we wtorek-niedzielę zaczyna się w następny).
- Film reklamowy „North Star”: `reels/north-star/`.
- Zostało / do sprawdzenia w kolejnych dniach: długie nagłówki po zmianach (np. plan-b2b, plan-abonament, plan-konsultacje) obejrzeć na telefonie; adresy `/plan-strona-ktora-sprzedaje`, `/plan-klienci-z-zagranicy`, `/plan-podwyzka-cen` nie pasują już dosłownie do tytułów (decyzja właściciela, czy zmieniać adresy); etap „Wystąpienia gościnne” w plan-marka-osobista; tygodnie z 6 zadaniami; kilka gwiazdek związanych z umówionym terminem (webinar, rozmowy) aplikacja i tak stawia w poniedziałek.
- Do decyzji właściciela: ujęcie z mężczyzną na ławce do filmu odrzucił filtr dostawcy; zastąpione zbliżeniem bohaterki.

### 2026-12-24 - dzień 2 (ukończony)
- Format zadań: nowe pola `steps` (kroki, w aplikacji lista kontrolna do odhaczania) i `tpl` (gotowiec do skopiowania, trafia do notatki zadania). Obsługa w `planTasks`, walidatorze, podglądzie `/demo` i w sekcji podglądu na stronie sprzedażowej; test jednostkowy dodany (43 testy przechodzą).
- Instrukcja dla redaktorów: `docs/plany-glebia-zadan.md`.
- Treść dopisana w 15 planach: plan-etat, plan-b2b, plan-firma, plan-freelancer-start, plan-oferta, plan-podwyzka-cen, plan-abonament, plan-konsultacje, plan-linkedin, plan-cold-mail, plan-polecenia, plan-rozmowy-sprzedazowe, plan-google-lokalnie, plan-zagranica, plan-case-study. Każda gwiazdka ma kroki i gotowiec; łącznie 511 gotowców, bez powtórzeń w obrębie planu. Sprawdzone skryptem: poza `steps`/`tpl` nic się w tych plikach nie zmieniło.
- Sprawdzone na oku: jedno zadanie z gwiazdką na stronie plan-linkedin (telefon). Nie sprawdzone: wygląd kroków i gotowca w samej aplikacji po zakupie (tylko test jednostkowy), lektura wszystkich gotowców.
- Zostało na dzień 3: pozostałe 15 planów (te, których nie ma na liście wyżej), według tej samej instrukcji.
- Na dzień 4: lista niespójności zgłoszonych przez redaktorów w `docs/plany-do-poprawy.md` (m.in. sprawdzić, czy czat w wizytówce Google jeszcze istnieje, limit notek w zaproszeniach LinkedIn, kolejność „prawnik przed zbieraniem adresów” w cold mailu).
- Do decyzji właściciela: czy w sprzedawanym plan-firma wolno poprawić pisownię tytułów („Ci”, „Twoi”, forma męska „zrobiłeś”); czy gotowce w pierwszej osobie mają mieć warianty rodzaju; strona sprzedażowa pokazuje gotowce z pierwszych tygodni za darmo (uznałem to za próbkę).

### 2026-12-25 - dzień 3 (ukończony)
- Kroki i gotowce dopisane w pozostałych 15 planach: plan-90-dni, plan-agencja, plan-ai-w-firmie, plan-delegowanie, plan-finanse, plan-kurs-online, plan-marka-osobista, plan-newsletter, plan-procesy, plan-produkt-cyfrowy, plan-reklamy-meta, plan-strona-www, plan-tydzien-pod-kontrola, plan-webinar, plan-youtube. Wszystkie 30 planów mają teraz kroki i gotowiec przy każdej gwiazdce; łącznie 988 gotowców. Sprawdzone skryptem: poza `steps`/`tpl` nic się nie zmieniło, brak powtórzeń, wykrzykników i prostych cudzysłowów.
- Test w aplikacji (zakup plan-linkedin w trybie demo, lokalnie): 59 zadań wczytanych, kroki widać jako podzadania do odhaczania, gotowiec jest w notatce. Znaleziony i poprawiony błąd: długie podzadania były ucinane w jednej linii, teraz się zawijają (`src/DetailPanel.tsx`, `src/styles.css`).
- Nie sprawdzone: pełna lektura gotowców (dzień 5), wygląd na iOS.
- Na dzień 4: lista około 80 niespójności w `docs/plany-do-poprawy.md` (dla wszystkich 30 planów). W trzech sprzedawanych planach wolno zmieniać tylko opisy, kroki i gotowce.
- Do decyzji właściciela: bez zmian względem dnia 2.

