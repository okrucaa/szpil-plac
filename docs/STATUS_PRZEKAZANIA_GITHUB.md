# Szpilplac — status przekazania

Stan na 2026-12-28.

## Repozytorium i bezpieczeństwo
- Repozytorium: https://github.com/okrucaa/szpil-plac
- Gałąź robocza: `szpilplac/modernizacja-robocza`
- Gałąź `main` nie była modyfikowana.
- Nie wykonano wdrożenia do Cloudflare ani publikacji produkcyjnej.

## Co znajduje się w gałęzi
- `site/index.html` — aktualny interfejs portalu.
- `site/manifest.json`, `site/sw.js`, `site/icon.svg` — podstawowe pliki aplikacji instalowalnej i pamięci podręcznej.
- `cloudflare/turn-worker.js` — pośrednik TURN.
- `cloudflare/wrangler-turn.toml`, `wrangler-site.toml` — przykładowe ustawienia wdrożeniowe.
- `docs/` — raporty i instrukcje.

## Ważne braki
1. Katalog `site/assets/games/` nie został jeszcze przeniesiony do repozytorium. Strona odwołuje się do ilustracji PNG w tej lokalizacji, więc kafelki gier mogą nie mieć grafik.
2. Nie wykonano testu w rzeczywistej przeglądarce, na telefonie ani pomiędzy dwoma publicznymi urządzeniami.
3. Nie zweryfikowano połączenia z prawdziwym dostawcą TURN ani konfiguracji konta Cloudflare.
4. Mechaniki gier i synchronizacja wieloosobowa wymagają dalszych testów i uzupełnień opisanych w raporcie testów.

## Następny etap
- Dodać wszystkie zasoby graficzne do `site/assets/games/` i sprawdzić zgodność nazw z identyfikatorami używanymi przez stronę.
- Uruchomić testy automatyczne oraz testy przeglądarkowe.
- Dopiero po przeglądzie wyników przygotować osobną propozycję wdrożenia. Nie łączyć tej gałęzi z `main` bez wyraźnej zgody właściciela.
