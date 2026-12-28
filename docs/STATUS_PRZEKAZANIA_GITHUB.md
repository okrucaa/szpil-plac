# Szpilplac — status przekazania

Stan: 28.12.2026  
Repozytorium: https://github.com/okrucaa/szpil-plac  
Gałąź: `okrucaa-remik-51-target-meld`
Ostatnia zmiana kodu: `85d91cceef79f0fcf7b146cf3c9860d375e4e6b7`

## Bezpieczeństwo
- `main` nietknięta.
- Nie wykonano wdrożenia do Cloudflare ani publikacji produkcyjnej.
- Nie zmieniano domen, DNS ani sekretów.

## Ostatnie potwierdzone testy
Przebieg [52224980484](https://github.com/okrucaa/szpil-plac/actions/runs/52224980484): **completed / success**. Wszystkie kroki zaliczone: składnia strony i PWA, TURN, logika gier, katalog i grafiki, prywatność multiplayer, Remik 51, rozkład i punktacja Scrabble, testy Makao/Scrabble.

## Zmiany wykonane
### Scrabble
- 100 płytek według polskiego rozkładu, w tym 2 blanki; losowanie Fishera–Yatesa i dobieranie z jednego worka.
- Plansza 15×15, pola premiowe, punktacja nowych słów i słów krzyżujących się, blank 0 pkt, premia 50 pkt za 7 płytek.
- Sprawdzanie ciągłości i połączenia z planszą; cofanie błędnego ruchu.
- Pasowanie, cofnięcie bieżącego ruchu, wymiana całej podstawki (tylko gdy worek ma min. 7 płytek).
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
- Scrabble: testy cofania, pasowania, wymiany całej podstawki i rozliczenia końcowego przechodzą.
- Remik 51: testy dokładania do układu, odrzucania niepasującej karty i odtwarzania talii przechodzą.
- Ostatni przebieg kodu to `52224980484` — success. Testuje także zakończenie Makao, odtwarzanie talii i punktację końcową Remika. Dodano kontrolę składni osadzonych skryptów i plików PWA.

## Pozostałe prace / ograniczenia
1. Scrabble: legalny słownik i automatyczna walidacja, wybór dowolnej liczby płytek do wymiany, test dwóch rzeczywistych klientów.
2. Remik 51: sekwensy dłuższe niż cztery karty są obsługiwane; pozostaje pełniejsza obsługa wariantów zasad i test dwóch klientów.
3. Makao: brak deklaracji „Makao” i kary za brak deklaracji; wariant reguł wymaga zatwierdzenia przez właściciela.
4. Multiplayer: testy rzeczywistych klientów, autorytatywna walidacja akcji po stronie hosta, odporność na błędne komunikaty i ponowne łączenie.
5. TURN: domeny CORS i sekrety muszą zostać sprawdzone w Cloudflare; brak dostępu do panelu z tej sesji.
6. PWA, offline, urządzenia mobilne i test wizualny nie zostały potwierdzone.
7. PNG nie ma w repo; 11 grafik SVG istnieje i jest sprawdzanych testem plików.
8. Nie wdrażać produkcji bez jawnej zgody właściciela.

## Instrukcja dla Cloudflare AI
Przeczytaj `CLOUDFLARE_AI_START_HERE.md` oraz ten plik. Kontynuuj na tej gałęzi od najnowszego commitu. Nie wracaj do starszych archiwów ani kopii „Zapisz stronę jako”. Programuj i testuj, nie kończ na raporcie. Nie modyfikuj `main` i nie wdrażaj produkcji.
