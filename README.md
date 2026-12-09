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
- **North Star** — kluczowe zadania tygodnia, zebrane w pasku nad planem.
- **Szczegóły zadania** — panel z prawej (na telefonie pełny ekran): termin, czas trwania, podzadania, notatki.
- **Przenoszenie nieukończonych zadań** na kolejny dzień (Ustawienia → Planowanie). Spotkania nie są przenoszone.
- **Kalendarz Google** — pobiera spotkania (link Meet, sala, uczestnicy) i tworzy spotkanie z Meet z zadania.

## Kalendarz Google — konfiguracja

Integracja działa w całości w przeglądarce, bez backendu. Potrzebny jest własny OAuth Client ID:

1. [Google Cloud Console](https://console.cloud.google.com/) → nowy projekt → włącz **Google Calendar API**.
2. **OAuth consent screen** → dodaj swój adres jako test user (lub opublikuj aplikację).
3. **Credentials → Create credentials → OAuth client ID → Web application**; w *Authorized JavaScript origins* dodaj adres aplikacji (np. `http://localhost:5173`).
4. Wklej Client ID w Planline → Ustawienia → Kalendarz Google → **Połącz z Google**.

Zakres uprawnień: `calendar.events`. Token dostępu żyje ok. godziny i jest trzymany tylko w sessionStorage — po wygaśnięciu aplikacja poprosi o ponowne połączenie.
