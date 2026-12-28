# Szpilplac — status przekazania

Stan integracji: 28.12.2026  
Repozytorium: https://github.com/okrucaa/szpil-plac  
Gałąź wdrożeniowa: `main` (`0b991581fa243a518ea87c442d8674c26f69afb4`).

## Aktualny stan nadrzędny
- PR #4 został scalony; nie ma otwartych PR-ów.
- Cloudflare Pages `szpilplac` jest połączony z repozytorium, gałąź produkcyjna `main`, katalog wynikowy `site`, automatyczne wdrożenia włączone.
- Cloudflare Workers Builds dla `szpil-plac-myszka-miki` zakończył podgląd gałęzi `main` powodzeniem.
- GitHub Actions dla commitu `0b991581` zakończył testy projektu i wdrożenie Pages powodzeniem.
- Głównym źródłem strony jest `site/index.html`; Cloudflare Pages publikuje katalog `site`, a główny `wrangler.toml` wskazuje zasoby `./site`.
- Starsze wpisy poniżej opisują historię gałęzi i wdrożeń. Nie należy traktować ich dawnych zakazów zmian `main` ani starych nazw gałęzi jako aktualnych.

## Bezpieczeństwo
- `main` nietknięta.
- Nie wykonano wdrożenia do Cloudflare ani publikacji produkcyjnej.
- Nie zmieniano domen, DNS ani sekretów.

## Ostatnie potwierdzone testy
Przebieg [52224980484](https://github.com/okrucaa/szpil-plac/actions/runs/52224980484): **completed / success**. Wszystkie kroki zaliczone: składnia strony i PWA, TURN, logika gier, katalog i grafiki, prywatność multiplayer, Remik 51, rozkład i punktacja Scrabble, testy Makao/Scrabble.

## Zmiany wykonane
### Katalog
- Usunięto „Kamera czy absurd?” wraz z kodem kamery, układem komunikatów multiplayer i grafiką SVG. Aktualny katalog zawiera 10 gier.

### Scrabble
- 100 płytek według polskiego rozkładu, w tym 2 blanki; losowanie Fishera–Yatesa i dobieranie z jednego worka.
- Plansza 15×15, pola premiowe, punktacja nowych słów i słów krzyżujących się, blank 0 pkt, premia 50 pkt za 7 płytek.
- Sprawdzanie ciągłości i połączenia z planszą; cofanie błędnego ruchu.
- Pasowanie, cofnięcie bieżącego ruchu, wymiana dowolnie wybranych płytek; stare płytki wracają do worka, który jest tasowany przed dobraniem tej samej liczby.
- Wymiana wymaga zaznaczenia co najmniej jednej płytki i worka zawierającego co najmniej tyle płytek, ile jest zaznaczonych. `scrabbleExchangeAll` zachowano dla zgodności; multiplayer używa akcji `scrabbleExchange` z indeksami zaznaczonych płytek.
- Koniec po sześciu kolejnych turach bez punktów lub po wyjściu przy pustym worku; rozliczanie wartości pozostałych płytek.
- Gość otrzymuje liczbę płytek w worku, ale nie ich kolejność.
- Brak automatycznej walidacji słów. OSPS PFS zabrania automatycznego pobierania/przetwarzania bazy; w UI pozostaje odnośnik do ręcznego sprawdzania.

### Remik 51
- Dokładanie pojedynczej karty do jawnie wybranego, pasującego układu.
- Odtwarzanie talii dobierania z odrzuconych kart po wyczerpaniu talii (zachowana wierzchnia karta).
- Rozliczenie punktów przeciwnika po wyjściu gracza.
- W commicie `85d91cce` dodano jawny wybór konkretnego układu docelowego — własnego lub przeciwnika; usunięto automatyczny wybór pierwszego pasującego układu.
- W multiplayer akcje `remikSelectTarget` i `remikLayoff` przekazują cel w payloadzie.
- Testy Remika i składni: 21 zaliczonych. Nie wykonano testów w przeglądarce ani testów dwóch klientów.
- Nie potwierdzono pełnej zgodności z konkretnym regulaminem turniejowym Remika 51.

### Makao
- Gdy karta zostawia gracza z jedną kartą, interfejs pozwala zadeklarować Makao.
- Zagranie ostatniej karty bez deklaracji jest blokowane.
- Brak deklaracji przed pierwszym ruchem przeciwnika daje karę dwóch kart graczowi, który jej nie złożył.
- Dodano synchronizację deklaracji i testy zasad w trybie lokalnym.

### PWA i aktualizacje
- Dodano wykrywanie utraty i przywrócenia połączenia z komunikatem w interfejsie.
- Dodano informację o dostępnej nowej wersji oraz przycisk aktywującej aktualizacji Service Workera.
- Service Worker został podniesiony do `szpilplac-shell-v3`.
- Zasoby lokalne używają aktualizacji w tle z zapasem buforowanego wariantu offline.
- Dodano test sprawdzający mechanizm `SKIP_WAITING`, wersję pamięci podręcznej i aktualizację zasobów w tle.

### Testy
- `testy/scrabble-tiles.test.mjs`
- `testy/makao-scrabble.test.mjs`
- `testy/remik.test.mjs`
- `testy/multiplayer-privacy.test.mjs`
- `testy/catalog.test.mjs`
- `testy/turn-worker.test.mjs`
- `testy/syntax.test.mjs`
- Wszystkie są włączone do GitHub Actions.

### Dodatkowe testy i ograniczenia po ostatniej zmianie
- 28.12.2026: pełny zestaw `node --test testy/*.test.mjs` — 78/78 testów zaliczonych.
- Memory rozpoznaje zwycięzcę i remis po ostatniej parze, blokuje dalsze ruchy i pokazuje wynik w nagłówku gry.
- Wisielec pokazuje zwycięzcę lub Wisielca po zakończeniu rundy i blokuje kolejne litery.
- Icy Tower blokuje uruchomienie następnej rundy przez gościa; tylko gospodarz może przejść do kolejnej rundy lub rewanżu.
- Bingo nie wybiera arbitralnego zwycięzcy przy remisie punktowym; remis pozostaje bez jednej osoby zwycięskiej.
- Naprawiono parser testu generatora floty; test potwierdził 10 pól i cztery jednostki o długościach 4, 3, 2, 1 bez stykania się.
- Scrabble: testy cofania, pasowania, wymiany całej podstawki i dowolnie wybranych płytek, zbyt małego worka, pustego wyboru, odznaczania oraz mapowania akcji multiplayer przechodzą.
- 28.12.2026: `node --test testy/makao-scrabble.test.mjs testy/scrabble-tiles.test.mjs testy/syntax.test.mjs` — 31/31 testów zaliczonych.
- Remik 51: testy dokładania do układu, odrzucania niepasującej karty i odtwarzania talii przechodzą.
- Ostatni przebieg kodu to `52224980484` — success. Testuje także zakończenie Makao, odtwarzanie talii i punktację końcową Remika. Dodano kontrolę składni osadzonych skryptów i plików PWA.

## Pozostałe prace / ograniczenia
1. Scrabble: legalny słownik i automatyczna walidacja oraz test dwóch rzeczywistych klientów.
2. Remik 51: sekwensy dłuższe niż cztery karty są obsługiwane; pozostaje pełniejsza obsługa wariantów zasad i test dwóch klientów.
3. Makao: przyjęto deklarację Makao i karę 2 kart w ramach wariantu wymagającego jawnego zatwierdzenia przed ruchem przeciwnika; nadal wymagany jest test rzeczywistego multiplayer.
4. Multiplayer: testy rzeczywistych klientów, autorytatywna walidacja akcji po stronie hosta, odporność na błędne komunikaty i ponowne łączenie.
5. TURN: domeny CORS i sekrety muszą zostać sprawdzone w Cloudflare; brak dostępu do panelu z tej sesji.
6. PWA i Service Worker mają kontrolę składni oraz testy, ale instalacja, aktualizacja i tryb offline na prawdziwej domenie oraz urządzeniach mobilnych nie zostały potwierdzone wizualnie.
7. PNG nie ma w repo; 11 grafik SVG istnieje i jest sprawdzanych testem plików.
8. Nie wdrażać produkcji bez jawnej zgody właściciela.

## Instrukcja dla Cloudflare AI
Przeczytaj `CLOUDFLARE_AI_START_HERE.md` oraz ten plik. Kontynuuj na tej gałęzi od najnowszego commitu. Nie wracaj do starszych archiwów ani kopii „Zapisz stronę jako”. Programuj i testuj, nie kończ na raporcie. Nie modyfikuj `main` i nie wdrażaj produkcji.


## Aktualizacja integracji — 28.12.2026
- Zintegrowano stan etapu 2 z PR #2 / gałęzi `szpilplac/etap-2-remik-scrabble` do gałęzi roboczej `szpilplac/modernizacja-robocza`.
- Przywrócono nazwę projektu Pages `szpilplac`, zachowano katalog `./site` i dodano `[previews]` wymagany przez `npx wrangler preview`.
- Dodano test regresji konfiguracji podglądu Cloudflare w `testy/syntax.test.mjs`.
- Workflow GitHub Actions uruchamia się także przy zmianach na `szpilplac/modernizacja-robocza`.
- PR #3 zamknięto jako zastąpiony przez PR #4. PR #4 pozostaje roboczy/draft; nie scalono go do `main`.
- GitHub Actions dla commitu `c670c3a2efcb591de3aad5f98f6ae127cbd9c0c4` zakończył się `success` dla pełnego zestawu testów. Dodatkowe testy po dodaniu testu konfiguracji są w toku.
- Kompilacja Cloudflare potwierdziła sukces dla wcześniejszego commitu `4b633224`; zintegrowany stan wymaga osobnego potwierdzenia przez Cloudflare.
