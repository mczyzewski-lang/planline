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

