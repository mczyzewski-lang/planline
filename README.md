# Planline

Tygodniowy task manager, mobile-first. Dane trzymane lokalnie w przeglądarce (localStorage).

## Uruchomienie

```bash
npm install
npm run dev      # tryb deweloperski
npm run build    # produkcja → dist/ (statyczne pliki, dowolny hosting)
npm test         # testy parsera szybkiego dodawania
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

Zakresy: `openid email profile calendar.events`. Token dostępu żyje ok. godziny i jest trzymany tylko w sessionStorage — po wygaśnięciu aplikacja poprosi o ponowne zalogowanie jednym kliknięciem. Zadania pozostają w localStorage przeglądarki; logowanie nie synchronizuje ich między urządzeniami.

## Udostępnienie innym użytkownikom

- Ustaw `VITE_GOOGLE_CLIENT_ID` na hostingu — wtedy nikt nie wkleja Client ID, tylko klika „Zaloguj się przez Google”.
- Ekran zgody typu *Internal* wpuszcza wyłącznie konta z Twojej organizacji Google Workspace. Dla osób spoza niej przełącz go na *External* i opublikuj. Zakres `calendar.events` jest „wrażliwy”: do czasu weryfikacji aplikacji przez Google użytkownicy zobaczą ostrzeżenie o niezweryfikowanej aplikacji, a limit to 100 kont.
- Każde konto ma własny zestaw zadań w danej przeglądarce (klucz `planline:tasks:<e-mail>`); praca bez logowania używa zestawu „guest”, który przy pierwszym logowaniu przechodzi na konto.
