# SZPILPLAC — raport testów wymaganych

Data: 27.12.2026  
Testowany materiał: `SZPILPLAC_KONTROLA_I_TESTY_UZUPELNIENIE.zip` (katalog `SZPILPLAC_ROBOCZY_PO_POPRAWCE_STATKI`).  
Testy wykonywano na rozpakowanej kopii. Nie zmieniano konta ani publikacji Cloudflare.

## Wyniki zaliczone

1. **Składnia JavaScript strony:** oba skrypty osadzone w HTML przeszły `node --check`.
2. **Składnia Service Workera:** `site/sw.js` przeszedł `node --check`.
3. **Składnia Workera TURN:** `cloudflare/turn-worker.js` przeszedł `node --check`.
4. **Struktura HTML:** 54 identyfikatory elementów; brak powtórzonych identyfikatorów.
5. **Odwołania lokalne:** brak brakujących lokalnych zasobów wskazanych przez `src`/`href` w HTML.
6. **Katalog gier:** znaleziono 11 pozycji; każda ma odpowiadający plik PNG.
7. **Pamięć podręczna:** wszystkie 11 plików PNG wymienionych w Service Workerze istnieje.
8. **Generator floty:** 10 000 prób. Każda flota miała 64 pola, dokładnie 10 zajętych pól i statki o długościach 4, 3, 2, 1; statki nie stykały się bokami ani narożnikami.
9. **Tasowanie:** 10 000 prób talii 52 kart; bez utraty lub duplikowania elementów.
10. **Kółko i Krzyżyk:** sprawdzono poprawną sekwencję zwycięstwa X oraz odrzucanie ruchu poza planszą i ruchu poza kolejnością.
11. **Worker TURN:** testy poprawnej odpowiedzi, CORS dla niedozwolonego pochodzenia, błędnej ścieżki, metody, brakującej konfiguracji, limitu 12 żądań na IP/minutę, błędu dostawcy, nieprawidłowej odpowiedzi dostawcy i wyjątku sieciowego — zaliczone.

## Testy niezaliczone / nieprzeprowadzone

1. **Test przeglądarkowy (desktop i telefon):** nieuruchomiony. Próba Chromium z Playwright została zablokowana przez środowisko (`ERR_BLOCKED_BY_ADMINISTRATOR`) zarówno dla lokalnego HTTP, jak i `file://`. Nie jest to wynik testu aplikacji.
2. **Test rzeczywistej rozgrywki między dwoma urządzeniami:** nieprzeprowadzony; brak podłączonego środowiska Cloudflare i dwóch zewnętrznych klientów.
3. **Pełne testy wszystkich 11 gier:** niezaliczone jako całość. Kontrole jednostkowe objęły generator floty, tasowanie i podstawowe reguły Kółka i Krzyżyka; pozostałe gry wymagają testów interakcyjnych i przypadków brzegowych.
4. **Test prawdziwego dostawcy TURN:** nieprzeprowadzony; testowano odpowiedzi Workera z atrapą dostawcy, nie prawdziwe dane konta.
5. **Test aparatu, dźwięku i zewnętrznych źródeł muzyki:** nieprzeprowadzony.
6. **Test publikacji i aktualizacji Service Workera na domenie produkcyjnej:** nieprzeprowadzony; produkcja nie była dotykana.

## Wykryte ograniczenia projektu, które nadal wymagają pracy

- Słownik 4P nie jest pełną implementacją turniejowego Scrabble: brak kompletnego słownika polskiego, pełnej walidacji słów i oficjalnej punktacji.
- Remik 51 nie ma dokładania kart do cudzych układów ani pełnej obsługi wariantów zasad.
- Makao implementuje tylko określony podstawowy zestaw zasad; lokalne warianty nie są konfigurowalne.
- Ograniczanie zapytań TURN korzysta z pamięci procesu Workera (`Map`), więc nie jest globalne ani trwałe między instancjami.
- Dokumentacja projektu sama wskazuje, że nie wykonano testu dwóch rzeczywistych urządzeń przez publiczny internet.

## Ocena końcowa

**Nie można uznać projektu za gotowy do publikacji.** Kontrole statyczne i wybrane testy jednostkowe przeszły. Testy przeglądarkowe, pełne testy gier, testy dwóch urządzeń i test produkcyjnego TURN pozostają nieprzeprowadzone. Raport nie oznacza tych obszarów jako zaliczonych.