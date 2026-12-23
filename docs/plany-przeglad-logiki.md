# Przegląd logiki gotowych planów Planline (redakcja, po polsku)

Kontekst i format plików: przeczytaj docs/plany-brief.md (cały).
Pliki są już napisane. Twoja rola: redaktor merytoryczny, który przechodzi przydzielone plany tydzień po tygodniu
i poprawia je w miejscu. Edytuj WYŁĄCZNIE narzędziem Edit (punktowe zamiany tekstu) - nigdy nie nadpisuj całego pliku.
Dotykasz tylko plików `src/shop/plans/<id>.json` i `src/shop/ads/<id>.json` swoich planów. Bez commitów, bez builda.
Po zmianach: `cd /home/user/planline && node scripts/plans.mjs <id>` musi dać OK.

Jak aplikacja rozkłada zadania: zadanie z `"star": true` (zawsze pierwsze w tablicy tygodnia) trafia na PONIEDZIAŁEK,
pozostałe zadania tygodnia po kolei na wtorek-piątek. Klient słyszy: „zadanie z gwiazdką zrób najpierw”.

Sprawdź i popraw:

1. **North Star da się zrobić jako pierwsze.** Jeśli zadanie z gwiazdką wymaga czegoś, co powstaje dopiero w zadaniach
   pomocniczych TEGO SAMEGO tygodnia (np. gwiazdka „Pokaż ofertę 2 osobom”, a pomocnicze „Napisz ofertę”), napraw to:
   a) przenieś przygotowanie do zadań pomocniczych poprzedniego tygodnia (zamieniając tam najsłabsze zadanie albo dopisując, max 6 zadań w tygodniu), albo
   b) zmień, które zadanie jest gwiazdką (gwiazdka musi zostać pierwsza w tablicy, więc przestaw kolejność i pole star), albo
   c) przeredaguj zadania pomocnicze tak, żeby były dalszym ciągiem gwiazdki (dokończenie, wysyłka do kolejnych osób, zapisanie wniosków).
   Zadania pomocnicze też mają mieć sensowną kolejność wtorek-piątek.
2. **Ciągłość między tygodniami.** Nic nie odwołuje się do rzeczy, której wcześniej nie zrobiono. Nazwy etapów (`phases`) pasują do tygodni.
3. **Gwiazdka przesuwa cel.** Jeśli gwiazdką jest porządkowanie albo czytanie, a w tygodniu jest rozmowa, wysyłka, publikacja, decyzja lub sprzedaż - zamień.
4. **Opisy `d`:** konkretne, wykonalne w jednym posiedzeniu, bez porad prawnych/podatkowych (odesłanie do prawnika/księgowej zamiast rady),
   bez obietnic wyniku, bez zmyślonych statystyk. Nazwy funkcji w narzędziach (Google, Meta, LinkedIn) opisowo, bez szczegółów, które mogły się zmienić.
5. **Rodzaj gramatyczny:** tam, gdzie to naturalne, unikaj form czasu przeszłego w rodzaju męskim skierowanych do klienta
   („zrobiłeś” -> „masz zrobione”, „gdy skończysz”); nie na siłę, bez „/-aś”.
6. **Liczby wpisane na sztywno** w `faq`, `lead`, `outcomes` i w pliku reklam (liczba zadań, tygodni, „12 gwiazdek”) muszą zgadzać się z planem po twoich zmianach.
7. **Styl:** zasady z briefu (zwłaszcza: tylko krótki myślnik, najlepiej żadnych myślników w środku zdania; bez wykrzykników; bez pustych przymiotników).
8. W reklamach: brak imion przykładowych osób, brak historii brzmiących jak zmyślone opinie klientów.

WYJĄTEK - plany `plan-etat`, `plan-firma`, `plan-b2b` były już sprzedawane: NIE wolno zmieniać tytułów zadań (`t`), ich kolejności,
liczby ani pola `star`. W nich poprawiasz tylko opisy `d` i pozostałe pola tekstowe.

Nie zmieniaj: `id`, `path`, `order`, `category`. Pól `title`, `head`, `em`, `productName` nie ruszaj (zajmie się nimi kto inny).

Raport na koniec: dla każdego planu wynik walidacji i lista zmian w 3-8 punktach (które tygodnie, co i dlaczego). Bez wklejania całych plików.
