# Planline

Tygodniowy task manager, mobile-first. Dane trzymane lokalnie w przeglądarce (localStorage); po zalogowaniu, gdy działa serwer z bazą, plan synchronizuje się między urządzeniami konta.

## Uruchomienie

```bash
npm install
npm run dev      # tryb deweloperski
npm run build    # produkcja → dist/ (statyczne pliki, dowolny hosting)
npm test         # testy parsera szybkiego dodawania
npm start        # serwer: podaje dist/ oraz API przestrzeni (wymaga wcześniejszego build)
```

## Funkcje

- **Tydzień**: telefon — jeden dzień + pasek dni (przesuń palcem, by zmienić dzień); desktop — cały tydzień w kolumnach, przeciąganie zadań między dniami.
- **Szybkie dodawanie** `hh:mm XXm Nazwa`, np. `13:00 60m Call`. Także `45m Raport`, `9:30 1h30m Warsztat`, a `*` na początku oznacza North Star.
- **North Star** — kluczowe zadania tygodnia, zebrane w pasku nad planem; limit na tydzień ustawiany w Ustawieniach, animacje (three.js) przy oznaczeniu i ukończeniu.
- **Tryb skupienia** — minutnik skupienie/przerwa (przycisk „Fokus” w górnym pasku albo „Skup się na tym” w zadaniu) z muzyką z YouTube: gotowe stacje i własne linki. Zwinięty działa dalej jako licznik w pasku.
- **Zaznaczanie wielu zadań** — Ctrl/⌘+klik (na telefonie przytrzymanie) i pasek akcji: ukończ, przenieś na dzień, usuń; zaznaczone zadania można też przeciągnąć razem.
- **Szczegóły zadania** — panel z prawej (na telefonie pełny ekran): termin, czas trwania, podzadania, notatki.
- **Przenoszenie nieukończonych zadań** na kolejny dzień (Ustawienia → Planowanie). Spotkania nie są przenoszone.
- **Logowanie przez Google** — ekran powitalny z jednym przyciskiem (można też pracować bez logowania).
- **Kalendarz Google** — pobiera spotkania (link Meet, sala, uczestnicy) i tworzy spotkanie z Meet z zadania.

## Logowanie przez Google — konfiguracja

Logowanie i kalendarz działają w całości w przeglądarce, bez backendu. Jedno okno zgody daje profil (imię, e-mail, zdjęcie) i dostęp do kalendarza. Potrzebny jest własny OAuth Client ID:

1. [Google Cloud Console](https://console.cloud.google.com/) → nowy projekt → włącz **Google Calendar API**.
2. **OAuth consent screen** → typ *Internal* (Google Workspace) albo *External* z Twoim adresem na liście test users.
3. **Credentials → Create credentials → OAuth client ID → Web application**; w *Authorized JavaScript origins* dodaj **każdy** adres, pod którym działa aplikacja (np. `http://localhost:5173` i adres produkcyjny) — bez ukośnika na końcu.
4. Podaj Client ID aplikacji na jeden z dwóch sposobów:
   - zmienna środowiskowa **`VITE_GOOGLE_CLIENT_ID`** ustawiona przy budowaniu (np. w Variables na hostingu) — wtedy nikt nie musi niczego wklejać,
   - albo pole *OAuth Client ID* na ekranie logowania / w Ustawieniach.

Zakresy: `openid email profile calendar.events`. Token dostępu żyje ok. godziny i jest trzymany tylko w sessionStorage — po wygaśnięciu aplikacja poprosi o ponowne zalogowanie jednym kliknięciem. Zadania leżą w localStorage przeglądarki; gdy działa serwer z bazą, zalogowane konto synchronizuje je między swoimi urządzeniami (`GET/PUT /api/plan`).

## Udostępnienie innym użytkownikom

- Ustaw `VITE_GOOGLE_CLIENT_ID` na hostingu — wtedy nikt nie wkleja Client ID, tylko klika „Zaloguj się przez Google”.
- Ekran zgody typu *Internal* wpuszcza wyłącznie konta z Twojej organizacji Google Workspace. Dla osób spoza niej przełącz go na *External* i opublikuj. Zakres `calendar.events` jest „wrażliwy”: do czasu weryfikacji aplikacji przez Google użytkownicy zobaczą ostrzeżenie o niezweryfikowanej aplikacji, a limit to 100 kont.
- Każde konto ma własny zestaw zadań w danej przeglądarce (klucz `planline:tasks:<e-mail>`); praca bez logowania używa zestawu „guest”, który przy pierwszym logowaniu przechodzi na konto.

## Przestrzenie (rozmowy i propozycje zadań)

Zalogowany użytkownik tworzy przestrzenie (np. projekt albo zespół); każda ma link z zaproszeniem (`?join=KOD`), zakładki Zadania · Czat · Ludzie, a w czacie `@` wywołuje osobę albo konkretne zadanie. W przestrzeni wypisuje się **zadania do wzięcia**: kto dołączy z linku, bierze zadanie do swojego planu jednym kliknięciem („Biorę”), a pozostali widzą, kto je robi i kiedy skończył. Kto wejdzie z linku i się zaloguje, dołącza do przestrzeni: dostaje wspólny kanał oraz rozmowy 1:1, w których każdy może każdemu zaproponować zadanie. Przyjęta propozycja trafia do lokalnego planu odbiorcy, a nadawca widzi tylko jej status (czeka / przyjęte / zrobione / odrzucone).

**Prywatność:** serwer przechowuje konta, członkostwa, wiadomości, propozycje, zadania wystawione w przestrzeni oraz plan zalogowanego użytkownika (jego zadania — do synchronizacji między urządzeniami; widzi go tylko to konto). Praca bez logowania zostaje wyłącznie w przeglądarce.

**Synchronizacja planu:** każde zadanie niesie czas ostatniej zmiany; przy różnicy między urządzeniami wygrywa nowsza wersja, a usunięcia są pamiętane 90 dni. Scalanie robi klient (`src/sync.ts`), serwer trzyma jeden dokument na konto z numerem wersji. Ustawienia (limit North Star, cel tygodnia, dźwięki) nie są synchronizowane.

Serwer (`server/index.js`, Express + WebSocket + Postgres) sam zakłada tabele przy starcie. Zmienne środowiskowe:

| Zmienna | Opis |
| --- | --- |
| `DATABASE_URL` | Adres bazy Postgres. Na Railway: w usłudze aplikacji dodaj zmienną z referencją `${{Postgres.DATABASE_URL}}`. Bez niej aplikacja działa, ale przestrzenie są wyłączone. |
| `GOOGLE_CLIENT_ID` | Opcjonalnie; domyślnie brany z `VITE_GOOGLE_CLIENT_ID`. Gdy ustawiony, serwer przyjmuje tylko tokeny Google wydane dla tego Client ID. |
| `GOOGLE_CLIENT_SECRET` | Opcjonalnie; sekret klienta OAuth (Google Cloud Console → Klienty → ten sam klient co Client ID). Z nim serwer sam odnawia dostęp do Kalendarza Google — użytkownik łączy kalendarz raz. Bez niego dostęp wygasa po godzinie i trzeba go odnawiać kliknięciem. Token odświeżania leży w bazie zaszyfrowany kluczem z tego sekretu; zmiana sekretu oznacza ponowne połączenie kalendarza przez każdego użytkownika. |
| `STRIPE_SECRET_KEY` | Opcjonalnie; klucz Stripe dla strony `/gotowy-plan`. Bez niego sklep działa w trybie demo (płatność udawana, nic nie jest pobierane). Klucz testowy `sk_test_…` włącza tryb testowy Stripe. Klucz `sk_live_…` jest ignorowany, dopóki nie ustawisz też `STRIPE_LIVE=1`. |
| `UPSELL_VIDEO_URL` | Opcjonalnie; adres wideo sprzedawanego po zakupie planu. Na produkcji (`STRIPE_LIVE=1`) bez niego dopłata za wideo nie jest oferowana. |
| `ADMIN_EMAILS` | Adresy kont administratora, po przecinku (np. `ala@firma.pl`). Opcjonalnie; dodatkowe konta, które po zalogowaniu widzą panel `/admin`. Konto właściciela jest administratorem zawsze (stała `OWNER_EMAIL` w `server/index.js`). |
| `SECRETS_KEY` | Opcjonalnie; długi losowy tekst, którym szyfrowane są klucze API wklejone w `/admin`. Bez niego używany jest `GOOGLE_CLIENT_SECRET`. Zmiana tej wartości oznacza ponowne wklejenie kluczy. |
| `DEV_AUTH` | Tylko do testów lokalnych (`DEV_AUTH=1` włącza logowanie bez Google). **Nigdy nie ustawiaj na produkcji.** |

Lokalnie: `DATABASE_URL=… DEV_AUTH=1 PORT=3001 npm start` i obok `npm run dev` (Vite przekazuje `/api` i `/ws` na port 3001); wejście z `?devuser=ala@x.pl&devname=Ala` loguje testowego użytkownika.

## Gotowe plany (`/gotowy-plan`, `/plan-firma-uslugowa`, `/plan-klienci-b2b`)

Trzy plany po 19 zł: „Z etatu na własną firmę” (`/gotowy-plan`, z filmem i dopłatą za wideo), „Firma usługowa, która zarabia” i „Pierwsi klienci B2B”. Lista planów i ich stron: `OFFERS` w `src/shop/plan.ts`; dane generuje `node scripts/gen-plans.mjs`. Strona główna pokazuje je w sekcji „Gotowe plany” (menu w prawym górnym rogu).

Strona sprzedażowa planu: film, zawartość, płatność, a po niej wczytanie planu do Planline, start okresu próbnego i okno z dopłatą za wideo.

- Treść planu: `src/shop/planEtat.ts` (wygenerowana z `reels/weeks-lists.js`). Ceny: `PRODUCTS` i `UPSELL` w `server/index.js`.
- Po zapłacie zadania planu trafiają do planu w tej przeglądarce (`src/shop/plan.ts`); po zalogowaniu przez Google synchronizują się z kontem.
- Okres próbny jest na razie tylko zapisem daty w przeglądarce — niczego nie odblokowuje ani nie pobiera.
- Dopłata za wideo: jedno kliknięcie tą samą kartą (Stripe, płatność poza sesją); gdy karta wymaga potwierdzenia albo płacono inaczej niż kartą, otwiera się zwykłe okno płatności.
- Film: `public/plan-media/vsl-etat.mp4`, budowany ze strony `reels/weeks6.html?r=w3&vsl=1`.


## Notatki i pliki przy zadaniach

- Notatki zadania mają prosty pasek formatowania (pogrubienie, kursywa, przekreślenie, listy). Notatka bez formatowania zostaje zwykłym tekstem; z formatowaniem zapisywany jest HTML ograniczony do kilku znaczników (`src/rich.ts`) i czyszczony przy każdym wyświetleniu.
- Pliki (do 10 MB każdy, do 10 na zadanie) leżą w pamięci przeglądarki (IndexedDB), a po zalogowaniu także w tabeli `files` w bazie (limit 300 MB na konto), żeby były dostępne na innych urządzeniach. Dostęp ma tylko właściciel konta. Usunięcie zadania nie usuwa jego plików z serwera.

## Administracja (`/admin`) i notatki głosowe

- **Panel `/admin`** — dostępny dla konta właściciela i kont z `ADMIN_EMAILS`. Pokazuje listę użytkowników (data dołączenia, ostatnia zmiana planu, liczba zadań, zajęte miejsce na pliki, ostatnie użycie notatki głosowej) oraz klucze API do zewnętrznych usług. Treści zadań nie są w panelu widoczne. Kliknięcie użytkownika rozwija jego historię: zakupy (plan, wideo, okres próbny, kwoty — tylko prawdziwe płatności liczą się do sumy), ostatnie logowanie, przestrzenie i oś zdarzeń ze ścieżki zakupowej. Zamówienie trafia do konta, gdy kupujący był zalogowany albo gdy później zalogował się w tej samej przeglądarce (konto zgłasza wtedy jej losowy identyfikator).
- **Klucze API** wkleja się w panelu. Leżą w bazie zaszyfrowane (AES-256-GCM), serwer nigdy ich nie oddaje — panel widzi tylko cztery ostatnie znaki.
  - `ElevenLabs` — transkrypcja nagrań (Speech to Text). Bez tego klucza mikrofon w aplikacji się nie pokazuje.
  - `Anthropic (Claude)` — rozpisanie transkrypcji na zadania (nazwa, dzień, godzina, czas trwania, opis; kilka zadań z jednej notatki). Bez tego klucza cała notatka trafia do jednego zadania.
- **Notatka głosowa** — zalogowany użytkownik widzi mikrofon w pasku dodawania (gdy pole jest puste). Nagranie (do 2 minut) idzie na serwer, stamtąd do transkrypcji i do modelu; aplikacja pokazuje rozpoznane zadania do poprawienia i dopiero po zatwierdzeniu je dodaje. Nagranie i transkrypcja nie są zapisywane ani logowane; w bazie zostaje tylko dzienny licznik użyć (limit 40 notatek na konto dziennie).

