# SZPILPLAC — PRZEJĘCIE PRAC PRZEZ CLOUDFLARE AI

To jest istniejący projekt produkcyjny rozwijany ostrożnie. Twoim zadaniem jest przejąć dalsze prace programistyczne i doprowadzić portal do jakości profesjonalnego serwisu gier przeglądarkowych. Nie kończ na analizie ani planie: wykonuj rzeczywiste, małe, sprawdzalne zmiany w kodzie.

## 1. Repozytorium i gałąź

- Repozytorium: https://github.com/okrucaa/szpil-plac
- Aktualna gałąź integracyjna i wdrożeniowa: `main`.
- PR #4 został scalony; wszystkie nowe poprawki integracyjne zapisuj na `main`, chyba że właściciel wskaże inaczej.
- Przed każdym zapisem pobierz aktualny HEAD `main` i sprawdź, czy nie pojawiły się nowsze commity.
- Właściciel wyraził zgodę na scalanie PR i konfigurację wdrożeń Cloudflare. Nie zmieniaj DNS, własnych domen ani sekretów bez odrębnej potrzeby i potwierdzenia.
- Nie używaj już historycznej gałęzi `szpilplac/modernizacja-robocza` jako celu wdrożenia.

## 2. Najważniejszy cel

Rozwijaj istniejący Szpilplac, nie twórz nowej strony od zera. Zachowaj istniejący adres, katalog, gry, pokoje, zaproszenia, multiplayer, synchronizację, wyniki, PWA i działające integracje. Docelowy wygląd: ciemny premium gaming, oszczędne neonowe akcenty, szerokie kafle z indywidualnymi ilustracjami, dopracowane ekrany gier, responsywność i płynne animacje.

Właściciel nie jest programistą. Sam podejmuj rozsądne decyzje techniczne; nie pytaj o drobiazgi. Pytaj tylko, gdy bez decyzji właściciela nie da się bezpiecznie ustalić wariantu zasad gry lub dostępu.

## 3. Zasady pracy

1. Najpierw zapoznaj się z całym repozytorium, szczególnie `site/index.html`, `site/assets/games/`, `cloudflare/`, `docs/`, `testy/` i plikami `wrangler`.
2. Przeczytaj `docs/SZPILPLAC_INSTRUKCJA_DLA_AI_CLOUDFLARE.txt`, `docs/AUDYT_KODU_2026-12-28.md` oraz `docs/RAPORT_TESTOW_2026-12-27.md`, jeśli są obecne.
3. Nie zakładaj, że opis w raporcie jest nadal aktualny. Zweryfikuj go w kodzie.
4. Przed większą zmianą sprawdź stan gałęzi i zrób mały, logiczny commit. Nie nadpisuj całego drzewa Git.
5. Każdą zmianę testuj. Dodawaj testy regresji do `testy/` i podłączaj je do `.github/workflows/testy.yml`.
6. Nie maskuj błędów i nie oznaczaj funkcji jako ukończonej bez dowodów.
7. Nie zastępuj mechaniki atrapami ani ekranami demonstracyjnymi.
8. Nie wstawiaj kluczy, tokenów ani haseł do kodu. Sekrety tylko jako zaszyfrowane ustawienia usług.
9. Nie usuwaj istniejących funkcji ani zasobów bez ustalenia ich zależności.

## 4. Priorytety techniczne

### A. Najpierw przywróć wiarygodny proces testów
- Uruchom wszystkie testy z `.github/workflows/testy.yml`.
- Napraw testy, które nie przechodzą, oraz sam kod, jeśli test ujawni rzeczywisty błąd.
- Nie obniżaj wymagań testów tylko po to, aby uzyskać zielony wynik.
- Testy Makao/Scrabble w `testy/makao-scrabble.test.mjs` były ostatnio dodawane i poprawiane; sprawdź ich aktualny wynik i popraw ekstrakcję metod, jeśli nadal jest zawodna.

### B. Scrabble — pełna mechanika
Obecna implementacja wymaga gruntownej weryfikacji. W szczególności:
- polski słownik i walidacja słów (wybierz legalne źródło/licencję; nie wymyślaj akceptacji słów);
- prawidłowe układanie nowych płytek w jednym wierszu lub kolumnie, z uwzględnieniem istniejących płytek;
- wszystkie utworzone wyrazy muszą być sprawdzone;
- pełna punktacja słów i pól premiowych, premia za bingo/wyłożenie całej podstawki, prawidłowy rozkład i dobieranie liter;
- cofanie błędnych ruchów bez utraty płytek;
- testy jednostkowe oraz testy rozgrywki dwóch graczy.
Nie twierdź, że to oficjalne Scrabble, jeśli zasady/licencja lub słownik nie są zgodne. Nazwa i zasady mogą wymagać neutralnego określenia gry słownej.

### C. Makao
- Zachowaj obecny wariant, dopóki nie zostanie ustalony kompletny zestaw reguł.
- Zidentyfikuj brakujące zachowania: deklaracja Makao, kara za brak deklaracji, koniec gry, dobieranie, kumulowanie kart karzących, kolejka po walecie.
- Nie wdrażaj nieuzgodnionego wariantu na ślepo. Przygotuj propozycję zasad i dopiero potem wprowadź ją jako jawny wariant konfiguracyjny albo poproś właściciela o jedną decyzję.
- Dodaj testy dla wszystkich przyjętych reguł.

### D. Pozostałe gry i sieć
- Przejrzyj wszystkie 10 gier: Scrabble, Makao, Remik 51, Bitwa Morska, Wisielec, Kółko i Krzyżyk, Memory, Golf Party, Icy Tower i Bingo muzyczne.
- Sprawdź multiplayer na dwóch rzeczywistych klientach, walidację komunikatów po stronie hosta, prywatność danych graczy i obsługę rozłączeń.
- Host przeglądarkowy nie jest serwerem autorytatywnym. Nie przedstawiaj tego modelu jako odpornego na oszustwa.
- Zweryfikuj TURN: domeny CORS muszą odpowiadać rzeczywistym domenom strony; wymagane sekrety powinny być skonfigurowane w Cloudflare, ale nie ujawniaj ich.
- Sprawdź PWA, aktualizacje Service Workera, tryb offline, urządzenia mobilne i wydajność.

### E. Wygląd i zasoby
- Zachowaj odrębne ilustracje dla każdej gry; nie stosuj jednego obrazka z podmienionym napisem.
- Sprawdź wszystkie ścieżki obrazów. Nie zakładaj, że pliki PNG są w repo, jeśli faktycznie ich tam nie ma.
- Zadbaj o dostępność, kontrast, obsługę klawiatury i `prefers-reduced-motion`.
- Optymalizuj ładowanie i rozmiary zasobów.

## 5. Konfiguracja wdrożenia

Plik `wrangler-site.toml` wskazuje katalog wynikowy Pages: `./site`. Zweryfikuj, czy to jest właściwy katalog projektu i czy pliki źródłowe są spójne z `site/index.html`. Nie zmieniaj domen, DNS, ustawień Pages ani produkcyjnych Workerów. Nie uruchamiaj poleceń wdrożeniowych.

## 6. Sposób raportowania

Po każdym etapie podaj krótko:
- co rzeczywiście zmieniłeś (pliki i commit);
- jakie testy uruchomiłeś i ich rzeczywisty wynik;
- co pozostało niezweryfikowane;
- jaki jest następny konkretny etap.

Nie raportuj samego planu jako wykonanej pracy. Nie pytaj właściciela o potwierdzenie każdej technicznej decyzji. Pracuj samodzielnie do granic bezpiecznego zakresu.


## 7. Najnowszy stan prac — 28.12.2026

Punkt odniesienia dla zmian kodu: `c6d808bf62a491f9ff1eb529fa5e6005baf48077`. Przebieg testów dla tego kodu: [52224385382](https://github.com/okrucaa/szpil-plac/actions/runs/52224385382) — zakończony powodzeniem. Dokumentacja była później aktualizowana osobnymi commitami. Przed rozpoczęciem pracy zawsze pobierz bieżący HEAD gałęzi.

W gałęzi dodano:
- `site/scrabble-tiles.js`: polski zestaw 100 płytek (98 liter i 2 blanki), losowanie Fishera–Yatesa, dobieranie z jednego worka, wartości liter, zbieranie słów i punktowanie wielu słów w ruchu;
- planszę 15×15, pola premiowe, blanki o wartości 0 i premię 50 pkt za wyłożenie całej podstawki;
- pasowanie, cofanie bieżącego ruchu, wymianę całej podstawki, zakończenie po sześciu kolejnych turach bez punktów i rozliczenie końcowe;
- ukrycie kolejności worka przed gościem przy jednoczesnym pokazaniu liczby pozostałych płytek;
- testy rozkładu, losowania, punktacji i geometrii Scrabble, prywatności multiplayer oraz kompletności katalogu gier;
- Remik 51: dokładanie pojedynczej karty do pierwszego pasującego układu, odtwarzanie talii z odrzuconych kart po wyczerpaniu stosu i rozliczenie punktów po wyjściu.

Ograniczenia, których Cloudflare AI ma nie ukrywać:
- Scrabble nie ma automatycznej walidacji słów. PFS zabrania automatycznego pobierania i przetwarzania bazy OSPS online. Wymaga to osobnej licencji albo innego legalnego słownika.
- Wymiana Scrabble obejmuje całą podstawkę, a nie dowolnie wybrane płytki.
- Remik automatycznie wybiera pierwszy pasujący układ przy dokładaniu karty; nie ma jeszcze wyboru celu.
- Nie wykonano testów dwóch rzeczywistych klientów ani testów przeglądarkowych.

Kopia strony pobrana przez właściciela z przeglądarki nie jest czystym eksportem Cloudflare. Nie nadpisuj nią gałęzi ani nie wracaj do archiwów V2/Codex.

## 8. Zmiany po poprzednim punkcie przekazania
- Scrabble: dodano przyciski pasowania, cofania bieżącego ruchu i wymiany całej podstawki (wymiana dostępna, gdy w worku jest co najmniej 7 płytek).
- Scrabble: zakończenie partii po sześciu kolejnych turach bez punktów; zakończenie po wyjściu gracza przy pustym worku; rozliczenie wartości pozostałych płytek.
- Scrabble: gość widzi liczbę płytek w worku, ale nie ich kolejność.
- Remik 51: zapis grup wyłożonych kart, automatyczne dokładanie pojedynczej karty do pierwszego pasującego układu oraz rozliczenie wartości kart przeciwnika po wyjściu.
- Remik 51: gdy talia dobierania się skończy, stos odrzuconych kart (poza wierzchnią kartą) jest tasowany i staje się nową talią.
- Testy rozszerzone o wymianę, pasowanie, cofanie i rozliczenie Scrabble oraz dokładanie kart i odtwarzanie talii Remika.


## 9. Dodatkowe kontrole — 28.12.2026
- Dodano `testy/syntax.test.mjs`: kontrola składni wszystkich osadzonych skryptów JavaScript, modułu Scrabble, Service Workera i poprawności manifestu PWA.
- Remik 51: sekwensy mogą być rozszerzane powyżej czterech kart; grupy tej samej wartości nadal mają limit czterech kart.
- Przebieg [52224844023](https://github.com/okrucaa/szpil-plac/actions/runs/52224844023) dla kodu `e4eb71e4` zakończony powodzeniem.


## 10. Dodatkowe testy końcowe bieżącej iteracji
- Makao: sprawdzono zakończenie partii po zagraniu ostatniej karty i odtwarzanie talii ze stosu odrzuconych po wyczerpaniu kart.
- Remik 51: sprawdzono rozliczenie wartości kart pozostałych u przeciwnika po wyjściu.
- Przebieg [52224980484](https://github.com/okrucaa/szpil-plac/actions/runs/52224980484) zakończył się `completed / success`.
