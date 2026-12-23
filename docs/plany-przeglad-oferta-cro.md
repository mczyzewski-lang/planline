# Przejście „oferta” i „CRO” po gotowych planach Planline (po polsku)

Najpierw przeczytaj `docs/plany-brief.md` (format, styl, zasady reklam Meta). Plany są napisane i mają już poprawioną logikę tygodni.
Edytuj WYŁĄCZNIE narzędziem Edit (punktowe zamiany), tylko pliki `src/shop/plans/<id>.json` i `src/shop/ads/<id>.json` swoich planów.
Bez commitów, bez builda. Po zmianach `cd /home/user/planline && node scripts/plans.mjs <id>` musi dać OK (pilnuje też długości pól).
NIE ruszaj tablicy `weeks` (zadań) ani `phases`, ani pól `id`, `path`, `order`, `category`. Przeczytaj jednak cały plan, żeby obietnice zgadzały się z zadaniami.
W planach `plan-etat`, `plan-firma`, `plan-b2b` nie zmieniaj też `title` ani `productName` (były już sprzedawane).

Pracuj w trzech krokach na każdym planie.

## Krok 0 - przekaz o AI (obowiązkowy)
Stary przekaz („AI nie zadzwoni do klienta”, „tego AI nie zrobi za ciebie”, „zadzwonić musisz ty”) jest NIEPRAWDZIWY i ma zniknąć ze strony i z reklam.
Nowy przekaz: AI wykona za ciebie wiele zadań (napisze maila, ofertę, prezentację, nawet zadzwoni), ale nie zdecyduje za ciebie, co jest ważne i do czego zmierzasz.
North Star to jedno zadanie w tygodniu, które przesuwa TWÓJ cel; plan pilnuje, żeby cel nie zginął w natłoku spraw.
Przepisz każdy hook, reklamę, ujęcie wideo, FAQ i zdanie w `lead`/`note`, które opiera się na starym przekazie. Hook o kącie „AI” zostaje, ale z nową tezą.
Nie twierdź, że AI czegoś „nie umie”; mów, że decyzja o kierunku i priorytecie należy do człowieka.

## Krok 1 - oferta (soczewka Hormoziego: wartość = wymarzony wynik x wiara, że się uda / czas x wysiłek)
Pola: `head`, `em`, `goal`, `start`, `outcomes`, `lead`, oraz (poza trzema starymi planami) `title`, `productName`.
- Wymarzony wynik: `head`+`em` i `goal` nazywają konkretny stan końcowy słowami klienta, nie temat. Bez obietnicy przychodu i wyniku zależnego od innych ludzi („rozmowy”, „wysłane oferty”, „gotowa strona” tak; „klienci”, „stały przychód” jako pewnik nie - jeśli tytuł tak brzmi, złagodź go tam, gdzie wolno, albo doprecyzuj w `em`/`goal`).
- Wiara: `outcomes` to 4 rzeczy, które klient BĘDZIE MIAŁ ZROBIONE po planie, policzalne i zgodne z zadaniami (sprawdź liczby w `weeks`).
- Czas: pokaż najszybszy efekt - co klient ma po pierwszym tygodniu (wpleć w `lead` jednym zdaniem, zgodnie z tygodniem 1).
- Wysiłek: jedno zadanie dziennie, gwiazdka w poniedziałek, 2-5 godzin tygodniowo tylko jeśli plan to uzasadnia; nie obiecuj łatwości.
- `start` (stan dziś) i `goal` (stan po planie) mają być wyraźnym kontrastem.
- Zero przesady: bez „gwarantowane”, „sprawdzony”, „najlepszy”, bez liczb wziętych z powietrza, bez fałszywej pilności.

## Krok 2 - CRO (konwersja strony i reklam)
Pola: `lead`, `pains`, `forWho`, `notFor`, `faq`, `note`, oraz w reklamach `hooks`, `ads` (primary, headline, description), `video`.
- `pains`: 3 konkretne sytuacje z życia, które klient rozpozna w 2 sekundy, pisane jego słowami, bez form typu „zrobiłem/zrobiłam” (pisz bezosobowo albo w czasie teraźniejszym).
- `lead`: pierwsze zdanie = problem lub wynik, nie opis produktu. Krótkie zdania.
- `faq`: odpowiada na realne obiekcje przed zakupem za 19 zł: ile czasu tygodniowo, co jeśli wypadnie tydzień, czy to nie jest lista z internetu / z AI (odpowiedź: kolejność i jedno zadanie North Star na tydzień), dla jakiej branży, co dokładnie dostaję. Bez obietnicy zwrotu pieniędzy i gwarancji (nie ma ich w ofercie).
- `forWho`/`notFor`: konkretne i uczciwe; `notFor` naprawdę odsiewa.
- Spójność przekazu reklama -> strona: `headline` każdej reklamy i hooki obiecują to samo co `head`+`em` strony.
- Reklamy zgodne z Meta: nie zwracaj się do cech osobistych („Masz długi?”, „Jesteś wypalony?”), nie obiecuj zarobku, cena 19 zł jednorazowo podana wprost, bez wykrzykników i emoji.
- Hooki mają być od siebie naprawdę różne (inny kąt, inna pierwsza myśl), 8-10 sztuk.
- Liczby wpisane na sztywno (tygodnie, zadania) muszą zgadzać się z planem. Policz zadania w `weeks`.
- Styl: tylko krótki myślnik i najlepiej bez myślników w środku zdania, bez pustych przymiotników, polszczyzna naturalna.

Raport: dla każdego planu wynik walidacji i 3-6 punktów: co było najsłabsze i jak to zmieniłeś (stare -> nowe dla `head`/`em`, jeśli zmienione). Bez wklejania plików.
