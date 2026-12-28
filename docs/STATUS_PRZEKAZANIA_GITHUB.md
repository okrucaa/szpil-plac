# Szpilplac — status przekazania

Stan na 28.12.2026, commit `fedda0c39e4624fed15ed1b49ed3db034e0cf9fc`.

## Repozytorium i bezpieczeństwo
- Repozytorium: https://github.com/okrucaa/szpil-plac
- Gałąź robocza: `szpilplac/modernizacja-robocza`
- `main` nie była modyfikowana.
- Nie wykonano wdrożenia do Cloudflare ani publikacji produkcyjnej.
- Ostatni przebieg GitHub Actions: [52223367301](https://github.com/okrucaa/szpil-plac/actions/runs/52223367301) — **success**.

## Co dodano w tej iteracji
- `site/scrabble-tiles.js`: 100 płytek w polskim rozkładzie, 2 blanki, losowanie bez zwracania, wartości punktowe, zbieranie słów i punktowanie ruchu.
- Scrabble: plansza 15×15, pola premiowe, blanki 0 pkt, premia 50 pkt za wyłożenie 7 płytek.
- Gość nie otrzymuje kolejności płytek pozostałych w worku.
- Service Worker: `szpilplac-shell-v2`, buforowanie modułu płytek.
- Nowe testy: `testy/scrabble-tiles.test.mjs`, `testy/multiplayer-privacy.test.mjs`, `testy/catalog.test.mjs`; wszystkie dodano do GitHub Actions.

## Ważne braki
1. Scrabble nadal nie ma automatycznej walidacji słów. PFS wyraźnie zabrania automatycznego pobierania i przetwarzania bazy OSPS online; pozostawiono jedynie ręczny odnośnik do sprawdzania spornych słów. Automatyczna walidacja wymaga odrębnego legalnego źródła.
2. Scrabble nie ma jeszcze wymiany płytek, pasowania, pełnego zakończenia partii i rozliczenia końcowego. Nie przetestowano dwóch rzeczywistych klientów.
3. Remik 51 nadal nie obsługuje dokładania do istniejących układów ani pełnego rozliczenia końca rozdania.
4. Makao nadal jest uproszczonym wariantem; brak deklaracji „Makao” i kary za brak deklaracji.
5. Multiplayer nie ma centralnego serwera autorytatywnego ani pełnego testu dwóch urządzeń.
6. TURN i sekrety Cloudflare nie zostały sprawdzone w panelu.
7. PNG nie ma w repo; pozostaje 11 SVG jako ścieżka zapasowa. Nie wykonano testu wizualnego w przeglądarce.
8. Nie wykonano testu przeglądarkowego PWA/offline ani urządzeń mobilnych.

## Produkcja a repozytorium
Właściciel przesłał zapis strony przez przeglądarkowe „Zapisz stronę jako”. Zapis ma lokalne ścieżki do CSS i PeerJS oraz dodatkowe znaczniki przeglądarki, więc nie jest czystym źródłem wdrożenia. W tej kopii widoczny jest statyczny katalog z nazwą „Słownik 4P”; aktualna gałąź ma dynamiczny katalog i nowsze poprawki. Nie zastępować aktualnej gałęzi tym zapisem ani archiwami V2/Codex.

## Następny etap
- Dokończyć walidację ruchów i słownik Scrabble, z poszanowaniem licencji OSPS.
- Dodać wymianę, pasowanie i zakończenie partii.
- Następnie rozszerzyć testy Remika i Makao.
- Przeprowadzić testy dwóch rzeczywistych klientów, PWA i mobilne.
- Zweryfikować TURN w Cloudflare dopiero z dostępem do panelu.
- Produkcję wdrażać wyłącznie po osobnej, jawnej zgodzie właściciela.
