# Głębia zadań: kroki i gotowce (po polsku)

Cel: klient, który zapłacił 19 zł, otwiera zadanie i od razu wie, co zrobić w najbliższych 30 minutach. Ma powiedzieć „ten plan jest faktycznie super”.
Najpierw przeczytaj `docs/plany-brief.md` (styl, zasady). Edytuj WYŁĄCZNIE narzędziem Edit (punktowo), tylko `src/shop/plans/<id>.json` swoich planów.
Bez commitów, bez builda. Po zmianach `cd /home/user/planline && node scripts/plans.mjs <id>` musi dać OK.

Do zadań w `weeks[].tasks[]` dochodzą dwa opcjonalne pola (dopisz je po `d`, przed lub po `star`):

- `"steps": ["...", "..."]` - 2 do 5 kroków, każdy 8-120 znaków. W aplikacji stają się listą kontrolną w zadaniu, którą klient odhacza.
  Każdy krok zaczyna się od czasownika w trybie rozkazującym, jest jedną czynnością i ma widoczny koniec („Wypisz 10 firm w tabeli”, nie „Zastanów się nad firmami”).
  Kroki rozbijają zadanie, nie powtarzają opisu `d` i nie dodają nowej pracy ponad to, co mówi tytuł. Ostatni krok to zwykle domknięcie: wyślij, zapisz, wpisz termin.
- `"tpl": "..."` - gotowiec do skopiowania, 80-900 znaków: wzór wiadomości lub maila, skrypt rozmowy (3-6 kwestii), szkielet oferty/strony/posta, lista pytań, wzór tabeli (nagłówki kolumn).
  Pisz go tak, żeby dało się go wkleić i podmienić fragmenty w nawiasach kwadratowych: [imię], [nazwa firmy], [twoja usługa], [kwota].
  Nowe linie zapisuj jako `\n` w JSON. Listy w gotowcu numeruj (1. 2. 3.), nie zaczynaj linii od „- ” (walidator to odrzuca). Bez cudzysłowu prostego w środku (używaj „ ”). Brzmi jak człowiek, nie jak szablon korporacyjny: krótko, konkretnie, bez „Szanowni Państwo”, bez wykrzykników.
  Bez obietnic, zmyślonych liczb i wyników klientów. W sprawach prawnych/podatkowych gotowcem jest lista pytań do prawnika lub księgowej, nie porada.

Zakres:
1. KAŻDE zadanie z gwiazdką (`"star": true`) dostaje `steps`. Dostaje też `tpl` wszędzie tam, gdzie da się dać coś do skopiowania (w większości tygodni się da: wiadomość, skrypt, szkielet, pytania, tabela).
2. Zadania pomocnicze: `tpl` tylko tam, gdzie zadanie polega na napisaniu lub powiedzeniu czegoś (wiadomość, oferta, ogłoszenie, pytania) - celuj w 1-2 gotowce na tydzień. `steps` w zadaniach pomocniczych tylko, gdy zadanie ma wyraźnie kilka etapów.
3. Gotowce w jednym planie nie mogą się powtarzać; kolejny mail to inny mail, dopasowany do etapu.
4. Zgodność: gotowiec i kroki muszą pasować do tytułu, opisu i do tego, co klient ma z poprzednich tygodni. Przekaz o AI: AI może napisać szkic, a decyzja o kierunku należy do człowieka (nie pisz, że AI czegoś nie umie).
5. Nie zmieniaj `t`, `d`, `star`, kolejności ani liczby zadań, `phases`, ani żadnych pól strony. Jeśli zauważysz błąd logiczny w zadaniu, opisz go w raporcie zamiast poprawiać.
6. Styl: tylko krótki myślnik „-”, bez długich myślników, bez wykrzykników, bez emoji.

Raport: dla każdego planu wynik walidacji, liczba zadań z `steps` i z `tpl`, 2 przykłady gotowców (tytuł zadania + pierwsze zdanie), ewentualne zauważone błędy logiczne.
