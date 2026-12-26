# Test kupującego i poprawki (dzień 4)

Najpierw przeczytaj `docs/plany-brief.md`, `docs/plany-przeglad-logiki.md` i `docs/plany-glebia-zadan.md`. Dla swoich planów przeczytaj też ich sekcje w `docs/plany-do-poprawy.md` (oraz sekcje wspólne).
Edytuj WYŁĄCZNIE narzędziem Edit (punktowo), tylko `src/shop/plans/<id>.json` swoich planów. Bez commitów, bez builda. Po zmianach `cd /home/user/planline && node scripts/plans.mjs <id>` musi dać OK.

## Krok 1 - ocena oczami kupującego
Jesteś sceptycznym klientem, który zapłacił 19 zł i ma 2-5 godzin tygodniowo. Przeczytaj cały plan tydzień po tygodniu (tytuły, opisy, kroki, gotowce) i oceń 1-10:
- konkret (czy wiem, co zrobić w najbliższych 30 minutach),
- kolejność (czy nic nie opiera się na czymś, co powstaje później),
- wykonalność w 2-5 h tygodniowo,
- tydzień 1 (czy po 7 dniach mam widoczny wynik, który mogę komuś pokazać lub policzyć),
- gotowce (czy da się je wkleić i wysłać po podmianie nawiasów; czy brzmią jak człowiek).
Zapisz ocenę PRZED poprawkami i listę powodów, dla których nie jest to 9-10.

## Krok 2 - poprawki
Popraw wszystko z `docs/plany-do-poprawy.md` dla swoich planów oraz to, co sam znalazłeś. Cel: każdy plan co najmniej 8, tydzień 1 z widocznym wynikiem.

Co wolno zmieniać:
- zawsze: `d`, `steps`, `tpl` (także dopisać brakujący gotowiec lub wariant „co robisz, gdy nie ma zapytań / nikt nie odpisał / prawnik jeszcze nie odpowiedział”);
- w planach INNYCH niż plan-etat, plan-firma, plan-b2b: także `t` (tytuł zadania) i kolejność zadań w obrębie tygodnia lub przeniesienie zadania do sąsiedniego tygodnia, jeśli to naprawia logikę. Pierwsze zadanie tygodnia zawsze ma `"star": true` i tylko ono. Liczba tygodni i ŁĄCZNA liczba zadań planu nie może się zmienić (strony i reklamy ją podają). W każdym tygodniu zostaje 2-8 zadań. Tytuły nie mogą się powtarzać w planie.
- w plan-etat, plan-firma, plan-b2b: TYLKO `d`, `steps`, `tpl`. Tytułów, kolejności i gwiazdek nie ruszaj; niespójność napraw opisem (np. „najpierw zrób X z zadania niżej”), krokami i gotowcem.
- pola strony (`head`, `outcomes`, `faq` itd.) tylko wtedy, gdy po poprawce stałyby się nieprawdziwe; każdą taką zmianę wypisz w raporcie.

Typowe naprawy:
- gwiazdka opiera się na czymś z późniejszego zadania tygodnia: przenieś przygotowanie do tygodnia wcześniej albo zrób je pierwszym krokiem gwiazdki i popraw opis;
- gwiazdka zależy od cudzej decyzji (rozmowa, odpowiedź, zapis): opis i ostatni krok mówią, co liczy się jako wykonanie, gdy druga strona nie odpowie (wariant minimalny, który zależy tylko od klienta);
- zadania, które się dublują: rozdziel zakres w opisach;
- formy męskie w opisach i gotowcach („zrobiłeś”, „niedostępny”): przepisz neutralnie (czas teraźniejszy, bezosobowo), bez zmiany tytułów w trzech sprzedawanych planach;
- przekaz o AI: AI wykona wiele zadań (szkic, zestawienie), decyzja o kierunku należy do człowieka; nie pisz, że AI czegoś nie umie.

Fakty, których NIE zgadujesz. Jeśli zadanie opiera się na funkcji zewnętrznej usługi, opisz czynność i dodaj „sprawdź, czy twoje konto to ma”, zamiast obiecywać funkcję:
- Profil Firmy w Google: czat (wiadomości) w wizytówce został wyłączony w 2024 r. Nie obiecuj go; zostaje przycisk rezerwacji lub link do kontaktu, jeśli jest dostępny dla danej kategorii, oraz telefon.
- LinkedIn: bezpłatne konto ma niski miesięczny limit zaproszeń z notką (limit bywa zmieniany). Zadania z 20 notkami muszą mieć wariant: notki dla najważniejszych osób, reszta zaproszeń bez notki i wiadomość po przyjęciu.
- Automatyczny SMS po nieodebranym połączeniu zależy od telefonu lub operatora; nie obiecuj automatu, jeśli opis go nie daje.
- Prawo i podatki: tylko pytania do prawnika lub księgowej.

Styl: krótki myślnik „-”, bez długich myślników, bez wykrzykników, bez prostych cudzysłowów w tekście (używaj „ ”), listy w gotowcach numerowane, `d` 60-300 znaków, `t` 6-70 znaków, krok 8-120 znaków, `tpl` 80-900 znaków.

## Raport (krótko)
Dla każdego planu: ocena przed i po (z jednym zdaniem uzasadnienia), co widocznego klient ma po tygodniu 1, lista wprowadzonych zmian (tydzień, zadanie, co i dlaczego), zmiany w polach strony, punkty z listy, których NIE dało się naprawić w dozwolonym zakresie, i wynik walidacji.
