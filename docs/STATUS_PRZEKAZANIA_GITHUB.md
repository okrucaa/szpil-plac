# Szpilplac — status przekazania

Stan na 28.12.2026.

## Repozytorium i bezpieczeństwo
- Repozytorium: https://github.com/okrucaa/szpil-plac
- Gałąź robocza: `szpilplac/modernizacja-robocza`
- Gałąź `main` nie była modyfikowana.
- Nie wykonano wdrożenia do Cloudflare ani publikacji produkcyjnej.

## Co znajduje się w gałęzi
- `site/index.html` — aktualny interfejs portalu.
- `site/manifest.json`, `site/sw.js`, `site/icon.svg` — podstawowe pliki aplikacji instalowalnej i pamięci podręcznej.
- `site/assets/games/` — 11 ilustracji SVG; strona najpierw próbuje PNG, a po błędzie przełącza się na SVG.
- `cloudflare/turn-worker.js` — pośrednik TURN.
- `cloudflare/wrangler-turn.toml`, `wrangler-site.toml` — przykładowe ustawienia wdrożeniowe.
- `docs/` — raporty i instrukcje, w tym audyt z 28.12.2026.

## Ważne braki
1. Pliki PNG nie znajdują się w aktualnym drzewie GitHub. Dostępne są odpowiadające im pliki SVG, ale nie wykonano testu wizualnego w przeglądarce.
2. Nie wykonano testu w rzeczywistej przeglądarce, na telefonie ani pomiędzy dwoma publicznymi urządzeniami.
3. Nie zweryfikowano rzeczywistego adresu strony, sekretów TURN ani konfiguracji konta Cloudflare. Domyślna lista dozwolonych źródeł Workera może nie odpowiadać adresowi strony.
4. Scrabble, Remik 51 i Makao mają niepełne lub uproszczone zasady.
5. Synchronizacja wieloosobowa i prywatność danych wymagają testów nadużyć, rozłączeń i ponownego łączenia.

## Następny etap
- Zweryfikować konfigurację TURN w Cloudflare.
- Dodać testy automatyczne logiki i synchronizacji.
- Uzupełnić zasady gier.
- Przeprowadzić testy przeglądarkowe i na dwóch urządzeniach.
- Dopiero po przeglądzie wyników przygotować osobną propozycję wdrożenia. Nie łączyć tej gałęzi z `main` bez wyraźnej zgody właściciela.
