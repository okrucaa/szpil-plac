# Szpilplac - plan realizacji

Stan integracji: 29.12.2026. Aktualizacja po PR #17. Aktualna gałąź wdrożeniowa: `main`. Pojedyncze źródło prawdy o etapach. Starsze wpisy w tym dokumencie opisują stan historyczny; przy rozbieżności pierwszeństwo ma ta notatka i bieżący kod.

### Ostatnia potwierdzona zmiana – grafiki kafelków
- Ukończone i zweryfikowane. Wgrano 10 grafik WebP do `site/assets/games/` i podłączono je do katalogu przez `gameCover(id)`.
- Ukończone i zweryfikowane. PR #10 scalony do `main`; testy PR i testy po scaleniu zakończone powodzeniem.
- Ukończone i zweryfikowane. Publikacja Cloudflare Pages po scaleniu zakończona powodzeniem; kontrola publicznej strony w zadaniu wdrożeniowym zaliczona.
- Ukończone i zweryfikowane. PR #13: zmieniono ładowanie 10 grafik WebP z `lazy` na `eager` (z niskim priorytetem pobierania), dodano testy obecności plików i konfiguracji ładowania; testy CI i publikacja podglądu Cloudflare zakończone powodzeniem, zmiana scalona do `main`.
- Ukończone i zweryfikowane. PR #15: usunięto nieużywane reguły CSS po ilustracjach SVG i nieaktywny selektor opakowania kafelka; dodano test regresyjny. Testy CI oraz publikacja podglądu Cloudflare zakończone powodzeniem, zmiana scalona do `main`.
- Ukończone i zweryfikowane. PR #17: usunięto nadpisywaną regułę układu kafelków dla szerokości 900 px i przeniesiono proporcje okładki do jednej końcowej reguły tabletowej; dodano test regresyjny. Testy CI zakończone powodzeniem.
- Ukończone i zweryfikowane. Po scaleniu PR #17 zakończyły się powodzeniem: budowanie, testy, wdrożenie oraz publikacja Cloudflare Pages.
- Do wykonania. Ręczna ocena wyglądu wszystkich kafelków po pełnym załadowaniu na komputerze i telefonie; automatyczny test wdrożenia nie zastępuje oceny wizualnej.

## ETAP A - Remik 51
- Ukończone i zweryfikowane. Wybór konkretnego układu docelowego.
- Ukończone i zweryfikowane. Wybór układu własnego lub przeciwnika.
- Ukończone i zweryfikowane. Walidacja poprawności celu.
- Ukończone i zweryfikowane. Podstawowe testy wyboru celu.
- [~] W trakcie pracy. Przegląd pełnej mechaniki i zgodności z wariantem zasad; rozszerzono obsługę sekwensów 3+ kart i dodano ochronę pustego/nieprawidłowego zaznaczenia.
- [~] W trakcie pracy. Weryfikacja wszystkich możliwych przypadków dokładania kart; istnieją testy wyboru konkretnego układu, dokładania do własnego i cudzego układu, błędnego celu i niedopasowanej karty.
- [~] W trakcie pracy. Nietypowe sytuacje, błędne ruchy i koniec rozgrywki; dodano testy pustego zaznaczenia, nieprawidłowej karty oraz sekwensu pięciu kart.
- Ostatnia aktualizacja: audyt wykrył, że algorytm dzielenia układów ograniczał sekwensy do maksymalnie 4 kart mimo że walidator dopuszczał dłuższe. Poprawiono algorytm; wyłożenie pustego zaznaczenia i zaznaczenia zawierającego nieprawidłową kartę jest teraz odrzucane.
- Weryfikacja rozszerzona: `node --test testy/remik.test.mjs testy/catalog.test.mjs testy/syntax.test.mjs` (wynik oczekuje na CI).
- Weryfikacja: `node --test testy/remik.test.mjs testy/syntax.test.mjs` (24/24).
- Ukończone i zweryfikowane. Synchronizacja wyboru układu przez akcje multiplayer.
- [~] W trakcie pracy. Dodano automatyczne ponowienie połączenia gościa i PeerJS reconnect gospodarza. Brak potwierdzenia rzeczywistego stanu po rozłączeniu; wymagany test dwóch rzeczywistych klientów.

## ETAP B - Scrabble
- Ukończone i zweryfikowane. Polski rozkład 100 płytek i wartości liter.
- Ukończone i zweryfikowane. Plansza 15x15 i pola premiowe.
- Ukończone i zweryfikowane. Podstawowa ciągłość i połączenie ruchu z planszą.
- Ukończone i zweryfikowane. Wymiana dowolnie wybranych płytek.
- Ukończone i zweryfikowane. Pusty wybór i zbyt mały worek.
- Ukończone i zweryfikowane. Kontrola słów głównych i krzyżujących się oraz obliczania punktów w jednym ruchu.
- Ukończone i zweryfikowane. Kontrola blanków, premii liter i słów, premiowanie tylko nowo położonych płytek oraz premii 50 punktów za siedem płytek.
- Weryfikacja: `node --test testy/scrabble-tiles.test.mjs testy/makao-scrabble.test.mjs` (34/34).
- Ukończone i zweryfikowane. Koniec gry i rozliczenie pozostałych płytek w istniejących testach.
- Ukończone i zweryfikowane. Dodano opcjonalny wczytanie legalnego słownika JSON z obowiązkowymi metadanymi licencji i walidacją ruchów. Rzeczywista baza OSPS/PFS nie została pobrana ani osadzona bez licencji.
- Ukończone i zweryfikowane. Mapowanie wymiany płytek w multiplayer.
- Ukończone i zweryfikowane. Maskowanie kolejności worka i cudzej podstawki w istniejącym teście prywatności.

## ETAP C - Makao
- Ukończone i zweryfikowane. Podstawowe dopasowanie kart.
- Ukończone i zweryfikowane. Kumulowanie 2 i 3.
- Ukończone i zweryfikowane. Deklaracja przy jednej karcie.
- Ukończone i zweryfikowane. Kara dwóch kart.
- [~] W trakcie pracy. Przegląd pełnego wariantu i sytuacji wyjątkowych.
- Ukończone i zweryfikowane. Kolejność ruchów i walet.
- Ukończone i zweryfikowane. Synchronizacja deklaracji i kar mapowana w multiplayer; prawdziwy test dwóch klientów pozostaje do wykonania.
- Weryfikacja: `node --test testy/makao-scrabble.test.mjs testy/multiplayer-privacy.test.mjs` (26/26).
- Ukończone i zweryfikowane. Zakończenie po ostatniej karcie w istniejącym teście.

## ETAP D - Pozostałe gry
Aktualny katalog: 10 gier. Scrabble, Makao i Remik są objęte wcześniejszymi etapami.
- Ukończone i zweryfikowane. Bitwa Morska: 10 pól floty, trafienie/pudło, kolejka i dziesiąte trafienie kończące partię.
- Weryfikacja: `node --test testy/game-logic.test.mjs testy/catalog.test.mjs` - testy logiki i katalogu zaliczone; testy realnego multiplayer z odległymi klientami pozostają do wykonania.
- Rozbudowano Wisielca: trening solo, pojedynek z przekazaniem urządzenia, sprint pięciu haseł, własne i losowane hasła, sześć kategorii, trzy poziomy trudności, jednorazowa podpowiedź za próbę, klawiatura ekranowa i fizyczna oraz punktacja sprintu.
- Multiplayer Wisielca: gospodarz wybiera hasło, gość zgaduje; synchronizacja przekazuje zamaskowany wzór, a testy obejmują prywatność hasła i mapowanie akcji gościa. Test dwóch rzeczywistych klientów pozostaje do wykonania.
- Ograniczenie Wisielca: hasła losowe pochodzą z wbudowanej polskiej puli offline; nie zintegrowano zewnętrznego słownika. Własne hasła są walidowane i nie trafiają do gościa w jawnej postaci.
- Weryfikacja: `node --test testy/hangman.test.mjs testy/game-logic.test.mjs testy/multiplayer-privacy.test.mjs testy/makao-scrabble.test.mjs testy/syntax.test.mjs` - testy logiki, trybów, synchronizacji i prywatności zaliczone.
- Ukończone i zweryfikowane. Kółko i Krzyżyk: ruchy, błąd, zwycięstwo i remis.
- Ukończone i zweryfikowane. Memory: wynik, remis i blokada po zakończeniu.
- Ukończone i zweryfikowane. Golf Party: wynik, remis i blokada uderzeń po meczu są zweryfikowane testami. Realna rozgrywka 3 trybów i dotykowa weryfikacja przeglądarkowa pozostają do wykonania.
- Ukończone i zweryfikowane. Icy Tower: wynik rundy i kontrola kolejnej rundy gospodarza są zweryfikowane testami. Realna seria ruchów i test dotykowy pozostają do wykonania.
- Ukończone i zweryfikowane. Bingo muzyczne: remis i zwycięzca.

## ETAP E - Multiplayer
- [~] W trakcie pracy. Komunikacja host/gosc.
- [~] W trakcie pracy. Walidacja akcji po stronie hosta.
- Ukończone i zweryfikowane. Blokada ruchów poza kolejką dla części logiki.
- Ukończone i zweryfikowane. Maskowanie prywatnych informacji w testach.
- [~] W trakcie pracy. Rozłączenie i ponowne połączenie: gość planuje ponowienie z kodem, gospodarz używa PeerJS reconnect. Test jednostkowy 8/8 z syntax; brak testu rzeczywistych klientów.
- [~] W trakcie pracy. Obsługa powtórzeń i błędnych komunikatów.
- Do wykonania. Rzeczywista rozgrywka dwóch klientów.

## ETAP F - Interfejs i wygląd
- [~] W trakcie pracy. Przegląd katalogu i responsywności; odświeżono oprawę kafli, kontrast, obramowania, podświetlenia, proporcje grafik i układ na telefonie.
- Ukończone i zweryfikowane. Dodano responsywne kafle, zawijanie kontroli Scrabble i `touch-action` na sterowanych elementach.
- Ukończone i zweryfikowane. Nagłówek katalogu pokazuje rzeczywistą liczbę 10 gier; test katalogu i HTML przechodzi.
- Ukończone i zweryfikowane. Liczba gier w nagłówku jest generowana z `GAMES_CATALOG.length`, a nie wpisana statycznie.
- [~] W trakcie pracy. Spójność 10 kafli i grafik WebP; nazwy katalogowe są po polsku tam, gdzie nie chodzi o oryginalną nazwę marki/gry; zachowano Scrabble i Icy Tower, a identyfikatory techniczne i adresy gier pozostają bez zmian. Wszystkie 10 plików WebP istnieje w repozytorium i jest wskazywanych przez `gameCover(id)`.
- [~] W trakcie pracy. Czytelność telefon/komputer; dodano osobne reguły układu dla dużego ekranu, tabletu i telefonu.
- Audyt katalogu: usunięto odziedziczone wewnętrzne wypełnienie całego kafelka przy szerokości do 620 px; okładka wraca do krawędzi karty, a odstępy pozostają wyłącznie w treści i stopce. Testy automatyczne i publikacja po ostatniej zmianie zaliczone; ręczne sprawdzenie na różnych szerokościach ekranu nadal do wykonania.
- Ujednolicono część tekstów lobby, pokoi, połączeń i sporów; nie zastępowano mechaniki ani nie zmieniano technicznych nazw wewnętrznych.
- Do wykonania. Poprawa nierówności wizualnych i przejścia.
- Ukończone i zweryfikowane. Istnieją kontrolki dźwięku i wyciszenia w interfejsie muzyki.
- Ukończone i zweryfikowane. Dodano dotykowe `touch-action`, eliminację podwójnego highlighta i zawijanie kontroli na telefonie.
- Ukończone i zweryfikowane. Pomiar lokalnego serwowania: index.html 203570 B, scrabble-tiles.js 5870 B, sw.js 1926 B; HTTP 200 dla strony i modułu.

## ETAP G - PWA i niezawodność
- Ukończone i zweryfikowane. Komunikaty offline/online i pamięć lokalna.
- Ukończone i zweryfikowane. Informowanie o nowej wersji i SKIP_WAITING.
- Ukończone i zweryfikowane. UI obsługuje `beforeinstallprompt` i oferuje instalację aplikacji.
- Ukończone i zweryfikowane. Zasoby statyczne są pobierane network-first z cache jako fallback, ograniczając serwowanie nieaktualnych plików.
- Weryfikacja: testy PWA i Service Workera oraz worker TURN (11/11).
- Ukończone i zweryfikowane. Live Worker `szpil-turn-api` wdrożony i odpowiada HTTP 200 z TURN/STUN dla produkcyjnego originu i lokalnego podglądu; CORS zawiera oba originy.
- Ukończone i zweryfikowane. Dodano `https://szpilplac.pl` i `https://www.szpilplac.pl` do CORS live Workera TURN; oba originy zwracają HTTP 200.
- Ukończone i zweryfikowane. Opublikowano portal Cloudflare Pages pod jedynym aktualnym adresem https://szpilplac.pages.dev/ z gałęzi `okrucaa-remik-51-target-meld`; tymczasowy projekt `szpilplac-gry` usunięto.
- Weryfikacja publikacji: strona główna, manifest PWA, Service Worker i moduł Scrabble odpowiadają HTTP 200; podgląd przeglądarkowy załadował wszystkie 10 gier. Aktualne kafelki korzystają z 10 grafik WebP; poprzednie pliki SVG pozostają w repozytorium jako nieużywane zasoby.
- Do wykonania. Własna domena `szpilplac.pl` / `www.szpilplac.pl`: oba adresy pokazują parking Aftermarket.pl, a dostęp do panelu rejestratora/strefy DNS nie jest potwierdzony. Nie można ich skierować na portal bez uprawnień do domeny; działającym adresem jest obecnie `szpilplac.pages.dev`.
- Ukończone i zweryfikowane. Dodano `https://szpilplac.pages.dev` do CORS Workera TURN; endpoint zwrócił HTTP 200 i serwery ICE dla tego originu.
- Ograniczenie: potwierdzono CORS i wydanie ICE, ale nie wykonano rzeczywistej rozgrywki między dwoma klientami ani testu połączenia TURN między różnymi sieciami.
- Ograniczenie: stan UI i funkcjonowanie WebRTC wymagają jeszcze realnego testu na dwóch urządzeniach oraz z TURN, którego konfiguracja jest ustawiona.
- Do wykonania. Rzeczywista aktualizacja na domenie.
- Do wykonania. Zachowanie po utracie internetu na urządzeniu mobilnym.
- Do wykonania. Odzyskiwanie połączenia w realnym multiplayer.
- Do wykonania. Weryfikacja urządzeń mobilnych i pamięci cache.

## ETAP H - Koncowa kontrola
- Ukończone i zweryfikowane. Pełny zestaw testów po ważnych zmianach: 112/112.
- [~] W trakcie pracy. Kontrola składni i konsoli.
- [~] W trakcie pracy. Kontrola wszystkich 10 gier: mechaniki i testy jednostkowe obejmują każdą pozycję, realna rozgrywka przeglądarkowa pozostaje do wykonania.
- Do wykonania. Kontrola multiplayer.
- Do wykonania. Kontrola telefon/komputer.
- [~] W trakcie pracy. Aktualizacja dokumentacji.
- Do wykonania. Raport końcowy.
