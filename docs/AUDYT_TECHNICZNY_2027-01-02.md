# SZPILPLAC — audyt techniczny aktualnego main

Data: 02.01.2027
Audytowany commit bazowy: `3e24222d9f415161ff07d3872757a0718750dc5b`.

## Metoda i granice

Przejrzano drzewo repozytorium, główny plik aplikacji, moduł płytek Scrabble, Service Workera, Workera TURN, konfiguracje Cloudflare, workflow CI oraz pliki testowe. Porównano zakres tematyczny biblioteki GameProgramBooks, szczególnie Game Programming Patterns, Game Engine Architecture, Multiplayer Game Programming, Code Complete, Refactoring i Video Game Optimization.

Nie twierdzę, że przeczytałem wszystkie książki ani że wykonano testy w prawdziwych przeglądarkach lub na dwóch urządzeniach. Wnioski wynikają z kodu i testów repozytorium. Zastosowane zasady: jawne przejścia stanów, oddzielenie odpowiedzialności, autorytatywne rozstrzyganie akcji, walidacja wejścia, ochrona przed nieaktualnymi zadaniami asynchronicznymi i testy regresji.

## Stan

- `main`: `3e24222d9f415161ff07d3872757a0718750dc5b`.
- Katalog zawiera dokładnie 10 gier: Scrabble, Makao, Remik 51, Statki, Wisielec, Kółko i Krzyżyk, Pamięć, Minigolf, Icy Tower i Bingo muzyczne.
- Główna aplikacja `site/index.html` ma około 319 KB i skupia interfejs, mechaniki, sieć, radio i integracje. Moduł płytek Scrabble jest osobnym plikiem.
- Workflow obejmuje składnię/PWA, TURN, logikę gier, Wisielca, katalog, prywatność, Remika, Scrabble i Makao.
- Aktualny przebieg push dla bazowego commita: run `53223345512`, zakończony powodzeniem.
- CI nie jest testem przeglądarkowym ani dowodem działania dwóch rzeczywistych klientów.

## Problemy i ryzyka

### Wysoki priorytet — multiplayer

1. Gospodarz jest zwykłą przeglądarką PeerJS, nie zaufanym serwerem. Model host-autorytatywny chroni przed przypadkowymi ruchami, ale nie przed zmodyfikowanym klientem gospodarza.
2. Walidacja komunikatów jest rozproszona. `Net.handleData` odczytuje `data.type` bez wspólnej walidacji schematu, rozmiaru i częstotliwości. `Engines.applyRemoteAction` ma listę dozwolonych akcji i sprawdza połączenie nadawcy, ale walidacja pól odbywa się w metodach poszczególnych gier.
3. `sendTo` filtruje kopię stanu, ukrywając ręce, płytki, kolejność worka, zakryte symbole Memory, flotę i hasło Wisielca. Testy obejmują wybrane pola, ale nie dowodzą braku innych kanałów ujawnienia ani odporności na zmodyfikowanego klienta.
4. Gość ponawia próbę połączenia, a po otwarciu połączenia host przesyła stan gry i radia. Brak testów dwóch urządzeń pokazujących, czy każda gra poprawnie odtwarza stan po dłuższym rozłączeniu.
5. Limit żądań Workera TURN jest przechowywany w pamięci procesu/isolate. Nie jest globalnym, współdzielonym limitem dla wszystkich isolate'ów.

### Wysoki priorytet — Radio i YouTube

1. `youtubeVideoId` jest elementem stanu radia, więc wybór filmu może dotrzeć do gościa w `MUSIC_SYNC`.
2. **Brak pełnej synchronizacji odtwarzania YouTube.** Iframe nie jest obsługiwany przez YouTube IFrame Player API. Play/pause/seek i pozycja czasu są synchronizowane dla HTML audio, nie dla YouTube. Obecny kod synchronizuje przede wszystkim wybór filmu.
3. Autoodtwarzanie na telefonach może zostać zablokowane przez przeglądarkę. `autoplay=1` nie omija wymogu gestu użytkownika. Potrzebny jest czytelny przycisk uruchomienia filmu na urządzeniu gościa.
4. Żądanie gościa jest obsługiwane przez hosta, ale brakuje potwierdzenia aplikacyjnego z identyfikatorem żądania i stanem przyjęcia/odrzucenia.
5. Każde urządzenie odtwarza własny osadzony film. Nie jest to wspólny strumień audio i nie można zagwarantować idealnej synchronizacji.

### Logika gier i asynchroniczność

1. **Memory — potwierdzony błąd:** timer zamykający niedopasowaną parę sprawdzał identyfikator gry i licznik, ale nie sprawdzał, czy stan należy nadal do tej samej partii. Po restarcie nowa partia mogła mieć taki sam licznik i zostać zmieniona przez stary timer. PR #37 dodaje kontrolę tożsamości obiektu stanu i test regresyjny.
2. Wisielec ma testy trybów, punktacji i prywatności hasła, ale potrzebuje scenariuszy rozłączenia podczas przygotowywania hasła, powtórzonych żądań, odświeżenia gościa i odrzucenia nieaktualnej odpowiedzi.
3. Scrabble ma testy rozkładu płytek i punktacji; walidacja słów zależy od opcjonalnego słownika. OSPS nie może być pobierany przez skrobanie ani integrowany bez zgody/licencji.
4. Remik 51 ma testy układów, dokładania i rozliczenia, lecz potrzebuje pełnych symulacji rozdań i krawędzi asa, jokerów, końca talii oraz legalności dokładania.
5. Makao ma testy wybranych zasad; trzeba jednoznacznie ustalić wariant kumulowania kar, deklaracji Makao, waleta, dobierania i zagrywania dobranej karty.
6. Statki mają testy floty i podstawowych strzałów; brakuje pełnych scenariuszy ustawienia, powtórzonych strzałów, zwycięstwa i wznowienia po połączeniu.
7. Kółko i Krzyżyk oraz Memory mają testy ruchów i wyniku; Memory otrzymuje dodatkowy test wyścigu czasowego.
8. Minigolf i Icy Tower zależą od czasu klatki. Potrzebne są testy różnych odstępów czasu, utraty klatek, rozłączenia i deterministycznego odtwarzania wejścia. Icy Tower wysyła stan sieciowy mniej więcej co 140 ms, co jest kompromisem między płynnością i przepustowością.
9. Bingo muzyczne ma testy wyboru zwycięzcy i remisu, ale nie pełny przebieg kolejki utworów, głosowania i zakończenia sesji.

### Architektura, wydajność i PWA

1. Duży `site/index.html` zwiększa koszt zmian i ryzyko ubocznych regresji. Nie należy go jednak przebudowywać jednorazowo. Wydzielanie modułów powinno następować stopniowo po dodaniu testów charakterystycznych.
2. PeerJS, czcionki i analityka są ładowane z zewnętrznych usług. Ich niedostępność może pogorszyć część funkcji. Warto dodać kontrolę błędu ładowania PeerJS i czytelny komunikat.
3. Service Worker stosuje network-first dla nawigacji i cache-first z aktualizacją w tle dla zasobów. Potrzebne są próby aktualizacji PWA, pracy offline i przejęcia nowej wersji na telefonie.
4. `cache.addAll(APP_SHELL)` może przerwać instalację Service Workera, jeśli choć jeden zasób powłoki nie zostanie pobrany. Lista powinna być mała, a wdrożenie sprawdzane.
5. Testy są głównie jednostkowe (funkcje wycinane z HTML) i tekstowe/regex. Nie obejmują pełnego DOM, polityk audio, dotyku, rozmiarów ekranu ani komunikacji dwóch przeglądarek.

## Priorytety

1. Naprawić wyścig czasowy Memory (PR #37).
2. Dodać walidację komunikatów sieciowych i limity akcji bez zmiany protokołu.
3. Dopracować przepływ YouTube: potwierdzenie startu na urządzeniu gościa, obsługa blokady autoodtwarzania i stan oczekiwania. Pełną synchronizację czasu/play/pause budować tylko przez oficjalne API odtwarzacza.
4. Dodać testy ponownego połączenia dla każdej gry i testy przeglądarkowe dwóch klientów.
5. Uzupełnić scenariusze całych rozdań Scrabble, Remika, Makao i Bingo.
6. Stopniowo rozdzielać moduły z głównego HTML.

## Zmiana rozpoczęta

PR #37 zawiera:
- kontrolę tożsamości stanu Memory przed wykonaniem opóźnionego timera;
- test regresyjny odtwarzający restart partii przed upływem timera.

Przebieg GitHub Actions dla PR #37: run `53224440632`, zakończony powodzeniem. Wszystkie kroki testowe zakończyły się powodzeniem; publikacja Pages została pominięta, bo PR nie jest scalony.

## Wniosek

Projekt ma szeroki zestaw funkcji i sensowny zestaw testów logiki, ale nie ma dowodu jakości rozgrywki na dwóch rzeczywistych urządzeniach. Największe ryzyka to granice zaufania multiplayer, obsługa rozłączeń, pełna synchronizacja YouTube i brak testów całych przebiegów gier. Naprawy powinny być małe, testowane i wdrażane pojedynczo.
