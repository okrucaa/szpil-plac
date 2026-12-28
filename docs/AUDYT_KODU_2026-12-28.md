# SZPILPLAC — audyt kodu i konfiguracji

Data: 28.12.2026
Gałąź: `szpilplac/modernizacja-robocza`
Audytowany commit bazowy: `24840ba840fd574cf39f4275d3553b273ce5e1c4`

## Zakres

Odczytano aktualne pliki `site/index.html`, `site/sw.js`, `site/manifest.json`, `cloudflare/turn-worker.js`, `cloudflare/wrangler-turn.toml`, `wrangler-site.toml` oraz dotychczasowe raporty. Przeanalizowano ścieżki synchronizacji PeerJS, filtrowanie prywatnych danych, obsługę ruchów zdalnych, logikę Remika, Makao, Scrabble, Bingo muzycznego i kamery.

Nie uruchomiono aplikacji w prawdziwej przeglądarce ani na dwóch urządzeniach. Nie wykonano wdrożenia.

## Ustalenia potwierdzone w kodzie

### 1. Scrabble — niepełna mechanika (wysoki priorytet)
- Zatwierdzanie ruchu sprawdza jedynie linię i ciągłość pól.
- Nie ma słownika ani sprawdzania, czy powstałe słowa są poprawne.
- Punktacja sumuje wartości nowo położonych liter i dodaje stałe 5 punktów za środek.
- Nie są liczone premie pól, słowa krzyżujące się ani pełna wartość utworzonych słów.
- Dobór liter jest losowany z ciągu znaków, bez właściwego rozkładu płytek.
Wniosek: obecna gra jest uproszczoną układanką literową, a nie pełnym Scrabble.

### 2. Remik 51 — brak dokładania do wyłożonych układów (wysoki priorytet)
- Wyłożone karty są zapisywane w `melded` jako płaska lista.
- Dostępne akcje pozwalają dobrać, wyłożyć nowe grupy/sekwensy i odrzucić kartę.
- Nie ma akcji dokładania kart do istniejących układów własnych lub przeciwnika.
- Nie ma pełnego rozliczenia punktów pozostałych kart po zakończeniu rozdania.
Wniosek: zasady są niekompletne; wariant asa i szczegóły rozliczeń trzeba ustalić przed wdrożeniem.

### 3. Makao — ograniczony zestaw reguł (średni priorytet)
- Kod obsługuje dopasowanie koloru/wartości, damę jako kartę uniwersalną, kumulowanie 2/3 i waleta pomijającego ruch.
- Nie ma deklaracji „Makao”, kar za brak deklaracji ani ustawień wariantów.
- Po dobraniu zwykłej karty ruch przechodzi dalej; nie ma wyboru, czy można ją od razu zagrać.
Wniosek: to uproszczony wariant, a nie kompletna implementacja ustalonych zasad.

### 4. Synchronizacja i prywatność danych (wysoki priorytet testów)
- Funkcja `sendTo` usuwa z kopii wysyłanej gościowi karty gospodarza, jego płytki Scrabble, ukryte symbole Memory, flotę gospodarza oraz hasło Wisielca.
- To dobre zabezpieczenie na poziomie wysyłanej kopii, ale nie jest równoznaczne z bezpiecznym serwerem autorytatywnym: gospodarz pozostaje zwykłym klientem przeglądarkowym, a PeerJS przesyła akcje bez centralnej walidacji.
- `handleData` przyjmuje komunikaty od połączonego klienta; akcje gier są filtrowane przez dozwoloną listę i część kontroli tur, ale nie ma ogólnego limitowania częstotliwości ani pełnej walidacji schematu komunikatów.
- Nie przeprowadzono testu dwóch prawdziwych klientów. Nie wolno uznać prywatności ani odporności multiplayer za potwierdzone.
Wniosek: przed publicznym uruchomieniem potrzebne są testy nadużyć, rozłączeń, ponownego łączenia i równoczesnych akcji.

### 5. TURN — konfiguracja wymaga potwierdzenia (wysoki priorytet przed multiplayer)
- Kod strony pobiera dane TURN z `https://szpil-turn-api.ciasto44-917.workers.dev/turn-credentials`.
- Worker domyślnie dopuszcza pochodzenie `https://szpil-plac-myszka-miki.ciasto44-917.workers.dev`, a nie adres wywoływanego Workera.
- Nagłówek Origin przeglądarki wskazuje adres strony, z której użytkownik korzysta, nie adres docelowego Workera. Jeżeli rzeczywista domena strony nie jest dokładnie na liście `ALLOWED_ORIGINS`, Worker odpowie 403.
- Worker wymaga sekretów `TURN_KEY_ID` i `TURN_KEY_API_TOKEN`; nie ma potwierdzenia, że ustawiono je w środowisku Cloudflare.
Wniosek: trzeba sprawdzić rzeczywisty adres strony i konfigurację sekretów w Cloudflare. Nie można tego potwierdzić z repozytorium.

### 6. Ilustracje i zasoby
- W repozytorium znajdują się 11 plików SVG w `site/assets/games/`.
- Katalog w HTML najpierw próbuje wczytać PNG, a po błędzie przełącza się na odpowiadający SVG.
- PNG nie znajdują się w aktualnym drzewie GitHub; raport testów z archiwum roboczego nie dowodzi ich obecności w repozytorium.
- Nie wykonano testu wizualnego w przeglądarce.
Wniosek: awaryjna ścieżka SVG jest w kodzie, ale rzeczywiste wyświetlanie trzeba sprawdzić na opublikowanym podglądzie.

### 7. Service Worker
- `site/sw.js` zapisuje powłokę aplikacji pod nazwą `szpilplac-shell-v1`.
- Przy aktywacji usuwa wszystkie inne pamięci podręczne tej aplikacji.
- Zasoby lokalne są buforowane po pierwszym pobraniu; nawigacja offline korzysta z `/index.html`.
- Nie ma testu aktualizacji wersji, instalacji PWA ani działania offline w przeglądarce.
Wniosek: wymagana jest próba aktualizacji i cofnięcia wersji na telefonie oraz komputerze.

## Rozbieżność dokumentacji naprawiona w tym commicie

Poprzedni plik statusu twierdził, że katalog ilustracji nie został przeniesiony. To nieaktualne: w aktualnym drzewie jest 11 plików SVG, a HTML ma mechanizm awaryjny PNG → SVG. Jednocześnie PNG nadal nie ma w repozytorium. Status został doprecyzowany, aby nie sugerować ani braku wszystkich grafik, ani obecności PNG.

## Kolejność dalszych prac

1. Zweryfikować rzeczywisty adres strony oraz ustawienia TURN w Cloudflare.
2. Przygotować automatyczne testy reguł i synchronizacji dla każdej gry.
3. Uzupełnić Scrabble, Remik 51 i Makao po ustaleniu wariantów zasad.
4. Przeprowadzić testy w przeglądarce na komputerze i telefonie oraz między dwoma urządzeniami.
5. Dopiero po pozytywnych testach wykonać przegląd wizualny i rozważyć wdrożenie.

## Ocena

Projekt pozostaje w fazie roboczej. Nie jest gotowy do publikacji. Ten audyt nie oznacza, że wykonano testy przeglądarkowe, testy dwóch urządzeń lub konfigurację Cloudflare.


## Uzupełnienie audytu — 28.12.2026

### Porównanie z kopią strony pobraną przez właściciela
Właściciel przesłał plik HTML zapisany z przeglądarki przez „Zapisz stronę jako” oraz lokalne zasoby CSS i PeerJS. Zapis HTML ma około 226 KB i zawiera dodatkowe znaczniki przeglądarki oraz lokalne ścieżki zasobów. Nie jest to surowa odpowiedź serwera ani pełny eksport Cloudflare, więc nie można z niego odtworzyć całego wdrożenia. W widocznym kodzie kopii katalog gier jest zapisany statycznie, pierwsza gra nazywa się „Słownik 4P”, a lokalne odnośniki CSS/PeerJS pochodzą z zapisu strony. Aktualna gałąź ma katalog generowany z danych gry, nazwę „Scrabble” i dodatkowe poprawki logiki. Nie wolno zastępować gałęzi roboczej tą kopią.

### Scrabble — zmiany wykonane po audycie bazowym
- Dodano `site/scrabble-tiles.js` z polskim zestawem 100 płytek: 98 liter i 2 blanki; rozkład odpowiada zestawowi PFS.
- Losowanie używa Fishera–Yatesa, a dobieranie pobiera płytki z jednego worka bez tworzenia nowych liter.
- Planszę zmieniono z 11×11 na 15×15.
- Dodano pola premiowe podwójnej/potrójnej litery i słowa; premia działa tylko dla nowych płytek w danym ruchu.
- Punktacja uwzględnia wszystkie utworzone słowa, w tym słowa krzyżujące się, blanki o wartości 0 i premię 50 pkt za wyłożenie siedmiu płytek.
- Pierwszy ruch musi utworzyć słowo co najmniej dwuliterowe; błędny układ jest cofany.
- Gość nie otrzymuje kolejności pozostałych płytek w worku.
- Service Worker został podniesiony do `szpilplac-shell-v2` i buforuje moduł płytek.

### Testy po zmianach
- Dodano `testy/scrabble-tiles.test.mjs` i włączono je do `.github/workflows/testy.yml`.
- Ostatni przebieg dla commitu `d58c6b36` (run `52222899520`) zakończył się powodzeniem; wszystkie kroki testowe TURN, logiki gier, Remika, rozkładu/punktacji Scrabble i charakterystyki Makao/Scrabble przeszły.
- Nie wykonano testu w prawdziwej przeglądarce ani testu dwóch rzeczywistych klientów.

### Nadal nieukończone
- Brak licencjonowanego słownika OSPS i automatycznej walidacji każdego słowa.
- Brak wymiany płytek, pasowania, zakończenia gry i końcowego rozliczenia punktów.
- Plansza i mechanika multiplayer wymagają testów integracyjnych.
- Nie uznawać Scrabble za ukończone, dopóki powyższe elementy nie zostaną wykonane i przetestowane.


### Dodatkowe kontrole — 28.12.2026
- Dodano testy `testy/multiplayer-privacy.test.mjs`: potwierdzają maskowanie ręki gospodarza, płytek gospodarza, kolejności worka Scrabble, zakrytych kart Memory, floty gospodarza i hasła Wisielca w kopii wysyłanej gościowi. Test nie zastępuje testu dwóch rzeczywistych klientów ani audytu protokołu.
- Dodano testy `testy/catalog.test.mjs`: sprawdzają 11 oczekiwanych identyfikatorów gier, unikalność, opisy, zasady i istnienie odpowiadających plików SVG.
- W interfejsie Scrabble dodano jawny odnośnik do OSPS online. Automatyczna walidacja nadal nie istnieje; OSPS jest dostępny online, a pełna wersja jest dystrybuowana jako produkt elektroniczny. Nie ustalono publicznego API ani licencji na osadzenie bazy w projekcie.
- Przebieg GitHub Actions `52223220975` dla commitu `d6395b2b` zakończył się powodzeniem.


### Potwierdzenie ograniczeń OSPS
Strona PFS OSPS online informuje, że prawa do bazy słów należą do Polskiej Federacji Scrabble, a automatyczne pobieranie wyników, przetwarzanie w programach i wykorzystanie komercyjne OSPS online są zabronione. Dlatego nie wolno budować integracji przez skrobanie strony ani pobierać bazy. W projekcie pozostaje wyłącznie ręczny odnośnik do OSPS online do użytku osobistego po zgłoszeniu sporu. Automatyczna walidacja wymaga osobnej, legalnej licencji/zgody albo innego słownika z licencją dopuszczającą takie użycie.


## Aktualizacja prac — 28.12.2026, commit c6d808bf

### Scrabble
- Dodano pasowanie i licznik sześciu kolejnych tur bez punktów.
- Dodano wymianę całej podstawki, gdy worek zawiera co najmniej 7 płytek. Płytki są dobierane przed zwrotem starych, następnie worek jest tasowany.
- Dodano cofanie wszystkich płytek bieżącej tury, z przywróceniem blanków.
- Dodano rozliczenie końcowe: przy wyjściu z pustym workiem wartość pozostałych płytek przeciwnika przechodzi na zwycięzcę; przy sześciu turach bez punktów wartości pozostałych płytek są odejmowane od obu wyników.
- Gość widzi liczbę płytek w worku, lecz nie ich kolejność.
- Ograniczenie: wymiana obejmuje całą podstawkę, nie dowolnie wybrane płytki. Słownik nadal nie jest automatyczny.

### Remik 51
- Dodano strukturę grup wyłożonych kart i możliwość dołożenia pojedynczej karty do pierwszego pasującego układu.
- Dodano ponowne utworzenie talii z odrzuconych kart, z zachowaniem wierzchniej karty.
- Dodano rozliczenie punktowe po wyjściu gracza.
- Ograniczenie: jeśli karta pasuje do kilku układów, wybór jest automatyczny i bierze pierwszy. Wymaga dalszego dopracowania interfejsu.

### Testy
Dodano testy nowych operacji Scrabble i Remika. Przebieg `52224385382` wykazał powodzenie wszystkich kroków testowych włącznie z nowymi testami Remika; końcowe sprzątanie zadania było jeszcze w toku w chwili odczytu.


## Potwierdzenie po iteracji Scrabble/Remik — 28.12.2026
Kod w commicie `c6d808bf62a491f9ff1eb529fa5e6005baf48077` przeszedł cały przebieg GitHub Actions `52224385382` (completed/success). Dodane testy obejmują wymianę całej podstawki, pasowanie, cofnięcie ruchu, zakończenie i rozliczenie Scrabble oraz dokładanie karty do układu i odtwarzanie talii Remika. Nie są to testy przeglądarkowe ani testy dwóch rzeczywistych klientów.


## Aktualizacja Remik 51 — 28.12.2026
Gałąź `okrucaa-remik-51-target-meld`, commit kodu `85d91cceef79f0fcf7b146cf3c9860d375e4e6b7`:
- Dodano jawny wybór konkretnego układu docelowego dla dokładanej karty — własnego lub przeciwnika; usunięto automatyczne wybieranie pierwszego pasującego układu.
- Akcje multiplayer `remikSelectTarget` i `remikLayoff` przekazują cel w payloadzie.
- 21 testów Remika i składni zaliczonych. Nie wykonano testów w przeglądarce ani testów dwóch klientów.


## Kontrola składni i dalsza korekta Remika — 28.12.2026
- Dodano `testy/syntax.test.mjs`, uruchamiany w GitHub Actions. Test kompiluje wszystkie osadzone skrypty JavaScript w HTML oraz sprawdza składnię modułu płytek i Service Workera; parsuje także manifest PWA.
- Remik 51: poprawiono walidację, aby sekwensy mogły mieć więcej niż cztery karty, podczas gdy grupy kart tej samej wartości pozostają ograniczone do 3–4 kart.
- Test rozszerzono o długi sekwens.
- Przebieg GitHub Actions `52224844023` dla commitu `e4eb71e4` zakończył się powodzeniem.


### Testy zakończenia i rozliczenia gier — 28.12.2026
- Makao: test ostatniej karty jako zwycięskiego ruchu oraz odtwarzania talii ze stosu odrzuconych.
- Remik 51: test sumy punktów kart przeciwnika i przeniesienia jej do wyniku zwycięzcy.
- Przebieg GitHub Actions `52224980484` dla commitu `780b2532` zakończony powodzeniem; wszystkie kroki testowe zielone.
