# OKO: dziennik wniosków i decyzji

Tu zapisujemy ustalenia, decyzje i wnioski z pracy nad projektem. Najnowsze wpisy są na górze.
Format wpisu: data, czego dotyczy, decyzja lub wniosek i krótkie uzasadnienie.

---

## 2026-12-08: `npm install` przed każdym uruchomieniem

**Decyzje**
- `run.sh` (używany przez skrót na pulpicie i autostart) najpierw robi `npm install`, a potem `npm run run`. Powód: po `git pull` na innym urządzeniu brakowało nowej paczki (`lucide`).
- Opcje: `--no-audit --no-fund` (szybciej, mniej komunikatów) i `--no-package-lock`, bo repozytorium nie ma `package-lock.json` i nie chcemy, żeby każde urządzenie tworzyło własny, nieśledzony plik.
- Jeśli `npm install` się nie uda (np. brak internetu przy starcie), skrypt wypisuje ostrzeżenie i uruchamia OKO z paczkami, które już są.
- Gdy wszystko jest zainstalowane, `npm install` trwa ok. 1,5 s na Raspberry Pi 5.

---

## 2026-12-08: Kominek (film z YouTube)

**Decyzje**
- Nowa strona `fireplace` (`frontend/src/modules/fireplace/FireplacePage.ts`) z filmem YouTube `sVQwfD5RxC4` („Fireplace 4K UHD”, FOBOS PLANET; osadzanie jest dozwolone, oEmbed zwraca 200).
- Jest w menu (ikona Lucide `Flame`, po kocie) i na liście stron w backendzie (`pages.ts`: „Kominek” 🔥), więc można ją też włączyć z panelu.
- Film wypełnia całe płótno: iframe 1920×1080 wyśrodkowany na 1080×1080 (jak `object-fit: cover`). Boki filmu są przycięte, ale okrąg jest wypełniony bez czarnych pasów.
- Parametry osadzenia: `autoplay=1`, `mute=1`, `loop=1` z `playlist=<id>` (bez `playlist` YouTube nie zapętla pojedynczego filmu), `controls=0`, `disablekb=1`, `fs=0`, `rel=0`, `iv_load_policy=3`, `playsinline=1`.
- **Bez dźwięku:** Chromium nie pozwala na autoodtwarzanie z dźwiękiem bez gestu użytkownika. Dźwięk wymagałby flagi `--autoplay-policy=no-user-gesture-required` w skryptach `chromium-*`.
- iframe ma `pointer-events: none`, żeby nakładki YouTube nie pojawiały się po dotknięciu. Dotyk trafia do strony, a menu działa normalnie.

**Weryfikacja**
- `tsc` (frontend i backend) przechodzi, a ESLint nie zgłasza nic w nowych plikach. Zrzut prawdziwego ekranu po `PUT /page {"page":"fireplace"}`: ogień na całym ekranie, bez napisów i przycisków YouTube, przycisk menu widoczny.

---

## 2026-12-08: Ustawienia zegara analogowego w panelu

**Decyzje**
- Nowe ustawienie `analogClock` (`backend/src/config/analogClockConfig.ts`):
  - `numerals`: `"all"` (1–12), `"quarters"` (12, 3, 6, 9) albo `"none"` (domyślnie),
  - kolory `#rrggbb`: `dialColor` (tarcza = całe okrągłe tło, domyślnie `#000000`), `tickColor` (linie pomocnicze i cyfry, `#ffffff`), `hourHandColor` i `minuteHandColor` (`#ffffff`), `secondHandColor` (sekundnik i kapsel, `#ff5a36`).
  - Walidacja: każdy kolor musi pasować do `#rrggbb` (zapisywany małymi literami), `numerals` musi mieć jedną z trzech wartości. Brakujące pola dostają wartości domyślne.
- Kreski minutowe mają 45% koloru linii pomocniczych (`color-mix`). Cyfry stoją na promieniu 320 px (R − 110), mają 80 px i kolor linii pomocniczych.
- Zrezygnowano z automatycznego doboru koloru kresek do tarczy (był przez chwilę), bo kolor linii pomocniczych ustawia się teraz ręcznie.
- **Panel → zakładka „Zegar analogowy”:** cyfry (Wszystkie / Co trzy / Żadne), pięć pól koloru (`<input type="color">`) i „Przywróć domyślne”. Każda zmiana zapisuje się od razu.
- **Ekran OKO, nowy wspólny `ConfigController`** (w `ApplicationContext`): `configController.watch(nazwa, domyślne)` zwraca `ObservableValue`, które aktualizuje się od razu po zapisie w panelu (jedna pętla `GET /config/<nazwa>/wait` na nazwę). Nowe ustawienia stron korzystają z niego. `BrightnessController` ma na razie własną pętlę.

**Weryfikacja**
- `tsc` i ESLint przechodzą. Walidacja odrzuca złe kolory.
- Zrzut prawdziwego ekranu: jasna tarcza `#f4f1ea`, ciemne kreski, cyfry 12/3/6/9 i czerwony sekundnik pojawiły się ok. 2 s po `PUT`. Wariantu „wszystkie cyfry” nie widziano na zrzucie, bo w międzyczasie użytkownik zmieniał ustawienia w panelu (ekran pokazał dokładnie zapisane wartości).

---

## 2026-12-08: Zegar analogowy

**Decyzje**
- Nowa strona `analogClock` (`frontend/src/modules/clock/AnalogClockPage.ts`) obok zegara cyfrowego `clock`. Jest w menu (ikona Lucide `Watch`, zaraz po zegarze cyfrowym) i w panelu („Strona ekranu”: „Zegar analogowy”, a dotychczasowy „Zegar” to teraz „Zegar cyfrowy”).
- SVG na płótnie 1080×1080: tarcza o promieniu 430 px (poza pasem menu 440–540), 60 kresek minutowych (półprzezroczyste) i 12 godzinowych (grubsze), wskazówki godzinowa (18 px), minutowa (11 px) i sekundnik w kolorze `#ff5a36` z kapslem na środku. Bez cyfr.
- Sekundnik porusza się płynnie: `requestAnimationFrame` ustawia tylko atrybut `transform` trzech wskazówek, bez przerysowywania komponentu Lit. Pętla zatrzymuje się w `disconnectedCallback`.

**Wnioski (debugowanie)**
- **Pułapka esbuild:** w komponencie z samym dekoratorem `@customElement` (bez pól z dekoratorami) esbuild wstawia przypisanie zwykłego pola klasy (`private frame: number | undefined;`) **przed** `super()`. Konstruktor rzuca wtedy `ReferenceError`, element się nie tworzy, a strona jest czarna. Obejście: `declare private frame…` (pole bez kodu w konstruktorze) albo pole z dekoratorem. `PhotoPage` działa, bo ma pola z `@state`.
- **Jak zobaczyć błędy kiosku:** Chromium w trybie headless z `--remote-debugging-port` i fontami Google zablokowanymi przez `--host-resolver-rules` (bez tego strona nie kończy ładowania), a do tego krótki skrypt Node przez CDP (`Runtime.consoleAPICalled`, `Runtime.exceptionThrown`, `Runtime.evaluate` z dostępem do Shadow DOM). Zrzut prawdziwego ekranu: `WAYLAND_DISPLAY=wayland-0 grim plik.png`.

**Weryfikacja**
- `tsc` i ESLint przechodzą. Zrzut prawdziwego ekranu o 01:17:32: wskazówki ustawione poprawnie, tarcza mieści się w okręgu, przycisk menu jest poza tarczą.

---

## 2026-12-08: Menu: ikony Lucide

**Decyzje**
- Ikony menu pochodzą z **Lucide** (`lucide` 1.88, licencja ISC, https://lucide.dev): liniowe SVG, ostre na ekranach 720 i 1080, w kolorze tekstu (`currentColor`), działają bez internetu.
- Helper `frontend/src/utils/icon.ts`: `icon(Clock)` zwraca szablon Lit z `<svg>`. Rozmiar i grubość kreski ustawia `NavigationBar` (`.button svg`: 55% średnicy, `stroke-width: 1.75`). Ikony importujemy po nazwie z `lucide` (pakiet nie ma `exports`, więc w trybie dev Vite i tak przygotowuje go w całości).
- Przypisanie: ⋮ → `EllipsisVertical`, zegar → `Clock`, Spotify → `Music` (alias `eighth-notes`, bo `music` nie ma w tej wersji jako osobnego pliku), zdjęcia → `Image`, księżyc → `Moon`, kot → `Cat` (zamiast `assets/icon_cat.png`), ustawienia → `Settings`, aktualizacja → `Download`, jasność → `Sun`, wyłączenie → `Power`.
- Klawiatura (litery, `↵`, `⌫`, `abc`…) zostaje tekstowa.
- `assets/icon_cat.png` nie jest już nigdzie używany (zostawiony w repozytorium).

**Weryfikacja**
- `tsc` i ESLint przechodzą. Zrzut ekranu z rozwiniętym menu: wszystkie ikony widoczne w okrągłych przyciskach z ramką, w pasie przy krawędzi okręgu.

---

## 2026-12-08: Menu: okrągłe przyciski

**Kontekst:** menu (`NavigationBar` i `MenuController`) ma dwa zadania: zmienia strony i pokazuje klawiaturę, gdy zaznaczony jest `input`. Upraszczamy je krok po kroku.

**Decyzje (krok 1: przyciski)**
- Przyciski są **okrągłe z okrągłą maską** (`border-radius: 50%` i `overflow: hidden`, więc zawartość, np. ikona kota, jest przycięta do koła) i mają **ramkę 2 px** (biała). Tło jest półprzezroczyste czarne (`rgba(0,0,0,0.6)`), żeby etykiety były czytelne na zdjęciach.
- Rozmieszczenie jak dotąd: `numberOfButtons` miejsc równo na okręgu, ze środkami na promieniu 490 px i kątem `(step + 0.5) · 360°/steps`. Średnica wynosi najwyżej 92 px (pas przy krawędzi ma 100 px) i maleje, gdy przycisków jest dużo, np. przy klawiaturze z 30 przyciskami. Etykieta ma 60% średnicy.
- Usunięto wycinki pierścienia (`clip-path` z trójkątem), maskę SVG `#navigation-mask`, `#navigation-clipPath`, `.contentBorder`, `.buttonBackground` oraz nieużywany plik `packages/frontend/navigation-mask.svg`.
- Dotyk łapią tylko przyciski (`pointer-events: auto`). Reszta pierścienia przepuszcza dotyk do strony pod spodem, a wcześniej cały pas przy krawędzi go blokował.

**Weryfikacja**
- `tsc` przechodzi. Na zrzucie ekranu (`grim`) przycisk „⋮” jest okrągły i ma ramkę.
- **Nie widziano** rozwiniętego menu ani klawiatury, bo nie da się zasymulować dotyku.

---

## 2026-12-08: Zegar: niewidoczne cyfry

**Wniosek**
- Cyfry zegara były białe na białych kafelkach. W commicie `1e9bbc3` `body` w `index.html` dostał `color: white`, a kafelki `.part` w `ClockNumber` mają `background-color: white` bez własnego koloru tekstu, więc go dziedziczyły. Po zaznaczeniu cyfry było widać.

**Decyzje**
- `.part` w `ClockNumber` ma jawnie `color: black`. Zasada na przyszłość: komponent z jasnym tłem ustawia własny kolor tekstu, bo domyślny na OKO jest biały.
- Usunięto pozostawiony napis „Test” z `ClockPage.render()` (był w lewym górnym rogu, poza okręgiem).

**Weryfikacja**
- Zrzut ekranu (`grim`): czarne cyfry 01:02 na białych kafelkach, bez napisu „Test”.

---

## 2026-12-08: Rozjaśnianie ekranu do 100% po dotknięciu

**Decyzje**
- Po każdej interakcji (`pointerdown`, `touchstart`, `keydown`, `wheel`, nasłuchiwane na `window` w fazie capture jako `passive`, więc nic nie blokują) ekran OKO świeci na 100%. Po `wakeSeconds` bez interakcji wraca do swojej jasności (auto albo suwak). Każda kolejna interakcja odlicza czas od nowa.
- `wakeSeconds` jest częścią ustawień `brightness` (domyślnie **10**, zakres 0–3600, **0 wyłącza** rozjaśnianie). W panelu w zakładce „Jasność” to pole liczbowe zapisywane od razu. Stare pliki `config/brightness.json` dostają 10 z wartości domyślnych.
- `BrightnessController` rozdziela jasność „własną” (`normal`, pokazywaną na stronie „Jasność”) od wysyłanej do `/light` (100 w czasie rozjaśnienia). Przeliczenie auto albo zmiana z panelu w trakcie rozjaśnienia nie przerywają go, a ekran wraca do nowej wartości po upływie czasu. Wyłączenie rozjaśniania (0) kończy trwające rozjaśnienie od razu.
- Suwak na ekranie OKO zapisuje tryb ręczny z zachowaniem `wakeSeconds`, a nie domyślnych 10 s. Przesuwanie suwaka to też interakcja, więc wybraną jasność widać dopiero po `wakeSeconds`.

**Weryfikacja**
- `tsc` i ESLint przechodzą. Walidacja `wakeSeconds` działa (−1 → 400). Ekran OKO po przeładowaniu nadal stosuje ustawienia (ręcznie 30% → 76/255). Przywrócono ustawienia użytkownika (`auto`, 83, 10 s).
- **Nie przetestowano** samego rozjaśnienia po dotyku: brak narzędzia do symulacji dotyku (`wtype`/`ydotool`). Do sprawdzenia ręcznie: `watch -n 0.5 cat /sys/class/backlight/*/brightness` i dotknięcie ekranu.

---

## 2026-12-08: Jasność w panelu administratora (auto albo suwak)

**Decyzje**
- Nowe ustawienie `brightness` = `{auto, value}` (`backend/src/config/brightnessConfig.ts`, domyślnie `{auto: true, value: 100}`), zapisywane jak inne przez `PUT /config/brightness`. Walidacja: `auto` musi być wartością logiczną, `value` liczbą od 0 do 100 (zaokrąglaną).
- **Auto działa jak dotąd:** ekran OKO (`BrightnessController`) liczy jasność z krzywej dnia (wschód i zachód słońca z geolokalizacji, inaczej 6:00 i 20:00). Teraz przelicza co 10 min zamiast co godzinę, a `/light` woła tylko przy zmianie wartości. **Bez auto** obowiązuje `value`.
- Ekran OKO nasłuchuje ustawień wstrzymanym żądaniem `GET /config/brightness/wait`, więc zmiana z panelu działa od razu.
- Suwak na stronie „Jasność” na ekranie OKO zapisuje teraz tryb ręczny w backendzie (`setManual`). Wcześniej zmieniał jasność tylko do następnej godziny. Pod wartością widać tryb: „auto” albo „ręcznie”.
- **Panel → zakładka „Jasność”:** checkbox „Auto” i suwak 0–100%. Każda zmiana zapisuje się od razu (`change`), bez przycisku „Zapisz”. Przy „Auto” suwak jest wyłączony.
- **Long polling jako wspólny mechanizm** (`backend/src/longPoll.ts`): tematy z wersją (`page`, `config:<nazwa>`), `notify()` i `longPoll(req, res, temat, snapshot)`. Strona ekranu korzysta z niego. Każdy `PUT /config/:name` budzi `GET /config/:name/wait`. Stan jest w `globalThis.__okoTopics` i `__okoPageState` (zmiana nazwy, bo stary `__okoPage` w działającym procesie miał inny kształt).
- Poprawka synchronizacji strony: ekran OKO zgłasza swoją stronę za każdym razem, gdy backend jej nie zna (`page: null`), np. po przeładowaniu kodu backendu, a nie tylko przy pierwszym połączeniu.

**Weryfikacja**
- `tsc` i ESLint przechodzą. Walidacja odrzuca złe dane, a wstrzymane żądanie dostaje nowe ustawienia w chwili zapisu.
- **Na prawdziwym podświetleniu** (`/sys/class/backlight/.../brightness`): ręcznie 40% → 102/255, ręcznie 70% → 178/255, auto o 00:53 → 1 (noc). Po teście zostało auto.

---

## 2026-12-08: Zmiana strony ekranu z panelu administratora (long polling)

**Decyzje**
- Zmiana strony idzie przez **wstrzymane żądanie HTTP** (long polling), bez WebSocketów.
- Backend (`src/page/`) trzyma w pamięci `{page, version}`. `version` rośnie przy każdej zmianie, a ta sama strona jej nie zmienia. Stan jest w `globalThis.__okoPage`, bo runner przeładowuje moduły backendu, a wstrzymane żądania muszą dostać zmianę także po przeładowaniu. Po restarcie procesu strona jest `null`, dopóki ekran OKO jej nie zgłosi.
- Endpointy: `GET /page` → `{page, version, pages}` (lista stron z nazwami i ikonami dla panelu, `pages.ts`), `PUT /page {page}` (walidacja, 400 dla nieznanej strony) i `GET /page/wait?since=<version>`. Ostatni odpowiada od razu, gdy wersja jest inna niż `since`. W przeciwnym razie czeka na zmianę, najdłużej 25 s, i wtedy zwraca stan bez zmian. Rozłączenie klienta zwalnia oczekiwanie.
- Identyfikatory w `backend/src/page/pages.ts` muszą zgadzać się z typem `Page` we frontendzie.
- **Ekran OKO** (`PageSyncController`) w pętli wysyła `GET /page/wait` (własny limit 35 s, po błędzie ponawia po 3 s). Zmianę strony z menu na ekranie zgłasza przez `PUT /page`, żeby panel widział aktualną stronę. Zmiany przyszłej z backendu nie odsyła z powrotem. Przy starcie: jeśli backend zna stronę, ekran ją przyjmuje, a jeśli nie, zgłasza swoją (z `localStorage`).
- **Panel → zakładka „Strona ekranu”:** kafelki stron, z zaznaczoną aktualną. Też nasłuchuje przez `GET /page/wait`, więc zmiana z menu na ekranie od razu pojawia się w panelu. Pętla kończy się przy wyjściu z zakładki (`AbortController`).
- `api.ts` w panelu ma `put`.

**Weryfikacja**
- `tsc` i ESLint przechodzą. Wstrzymane żądanie dostało zmianę po 2,01 s, czyli w chwili `PUT`. Przy starej wersji odpowiedź jest natychmiastowa (0,01 s), a bez zmiany przychodzi po 25,01 s. Przerwanie przez klienta nie psuje backendu.
- **Na prawdziwym ekranie** (zrzut `grim`): `PUT /page` „settings” przełączył OKO na ustawienia z kodem QR (mieści się w okręgu), a „clock” z powrotem na zegar.

---

## 2026-12-08: Logowanie do Spotify przez kod wpisywany w panelu administratora

**Odrzucone:** powrót z logowania na `http://127.0.0.1:8080/admin.html` z wklejaniem adresu na telefonie. Nie działało jak trzeba, cofnięte. Zostaje osobna strona logowania pod https (`packages/spotify`, hostowana na `teampretzels.com/spotify-redirect/`).

**Decyzje**
- **Panel → zakładka „Spotify”:** stan konta, przycisk „Zaloguj się do Spotify” (otwiera stronę logowania z `?clientId=...`) i pole na kod. Jest też „Wyloguj”.
- **Strona logowania (`packages/spotify`):** robi PKCE w przeglądarce (jest pod https, więc ma `crypto.subtle`). Po zalogowaniu generuje 8-znakowy kod bez mylących znaków (pokazywany jako `ABCD-EFGH`), zapisuje token w `backend.php?sessionId=<kod>` i pokazuje kod. `backend.php` bez zmian: odczyt kasuje wpis, więc kod jest jednorazowy. Zniknął stary tryb z `sessionId` w adresie i kodem QR na kiosku.
- **Backend OKO (`src/spotify/`):** `POST /spotify/code {code}` normalizuje kod (wielkie litery, bez myślnika), pobiera token z `backend.php`, sprawdza go odświeżeniem i zapisuje `refresh_token` oraz nazwę konta w `config/spotify.json` (poza `features.ts`, więc niedostępny przez `/config`). Odświeża token na 10 min przed wygaśnięciem (jedno odświeżenie naraz). Przy `invalid_grant` wylogowuje. Pozostałe endpointy: `GET status` (z `loginUrl`), `POST logout`, `POST import`, `GET token` (dla kiosku, bez `refresh_token`).
- **Kiosk:** `SpotifyController` z `BackendTokenStrategy` (własna `IAuthStrategy` SDK) bierze token z `GET /spotify/token`. Bez logowania strona Spotify pokazuje „Zaloguj się do Spotify w panelu administratora…”. Stary `refresh_token` z `localStorage` jest jednorazowo przenoszony do backendu. Usunięto `ClientId.ts` i `generateRandomString.ts`. `client_id` jest teraz w backendzie (`SPOTIFY_CLIENT_ID`).
- Przy okazji `SpotifyPage` zdejmuje listener `update` w `disconnectedCallback`.

**Wdrożenie**
- Nową stronę logowania trzeba zbudować (`npm -w @wojciechjerzy/oko-spotify run build`) i wgrać `packages/spotify/dist` na `teampretzels.com/spotify-redirect/`. Stara wersja na serwerze nie pokaże kodu.
- `dist` jest w `.gitignore`, ale `packages/spotify/dist` jest w gicie, więc nowe pliki dodajemy przez `git add -f`.

**Weryfikacja**
- `tsc` (frontend, backend) i ESLint przechodzą. Na działającym runnerze: `status` i `token` bez logowania, kod złej długości → 400, nieistniejący kod → 400. Cała droga przez prawdziwy `backend.php` sprawdzona fałszywym tokenem: zapis pod kodem, odbiór przez OKO, odrzucenie przez Spotify (`invalid_grant`) i jednorazowość kodu.
- **Nie przetestowano** prawdziwego logowania (wymaga wgrania nowej strony).

---

## 2026-12-08: Ustawienia funkcji w backendzie i formularz „Album Google” w panelu

**Decyzje**
- **Każda funkcja ma własny formularz i własne ustawienia.** W panelu to osobna sekcja (`src/admin/views/<Nazwa>View.ts` plus wpis w `views.ts`). W backendzie to osobny plik `packages/backend/config/<nazwa>.json`.
- Backend: `GET /config/:name` zwraca ustawienia (z wartościami domyślnymi), a `PUT /config/:name` je sprawdza i zapisuje. Odpowiedź to `{config, message}`, a przy błędzie 400 `{error}` z komunikatem po polsku dla użytkownika. Listę funkcji trzymamy w `src/config/features.ts`. Każda ma `defaults` i `validate` (wzór: `photosConfig.ts`). Nieznana nazwa daje 404.
- Zapis jest atomowy (plik tymczasowy i `rename`). Katalog `packages/backend/config` jest w `.gitignore`, bo to dane urządzenia.
- **Album Google:** ustawienia `photos` = `{albumUrl}`. Walidacja wymaga adresu `https://` i sprawdza, czy w albumie są zdjęcia (`fetchImageUrls`), a komunikat podaje ich liczbę. Puste pole usuwa album.
- Adres albumu nie jest już w `localStorage` kiosku (usunięto `state.photoUrl`). `GET /photo` sam bierze go z ustawień (parametr `?url=` nadal działa). Przy pierwszym starcie `main.ts` przenosi stary `data.photosUrl` do backendu i usuwa go z `localStorage` dopiero po udanym zapisie.
- Strona zdjęć na OKO nie ma już pola na adres. Bez albumu pokazuje komunikat „Ustaw album w panelu administratora…” i sprawdza ponownie co 10 s, więc zdjęcia pojawiają się chwilę po zapisie w panelu. Zmiana albumu na inny działa od następnego zdjęcia (co minutę).
- Panel: wspólne style sekcji są w `src/admin/styles.ts`, a `api.ts` ma `getConfig`/`saveConfig` i pokazuje treść błędu z backendu.
- Przy okazji `GET /photo` ma `try/catch` i `return` po 404. Wcześniej brak zdjęć kończył się błędem serwera.

**Weryfikacja**
- `tsc` (frontend, backend) i ESLint dla zmienionych plików przechodzą. Na działającym runnerze: `GET /config/photos` → `{"albumUrl":""}`, nieznana funkcja → 404, zły URL, `http://` i strona bez zdjęć → 400 z opisem i bez zapisu, preflight CORS dla `PUT` → 204, `/photo` bez albumu → 400.
- Nie testowano zapisu prawdziwego albumu (brak linku).

---

## 2026-12-08: Kod QR do panelu administratora na stronie ustawień

**Decyzje**
- Strona `settings` pokazuje kod QR z adresem panelu, np. `http://192.168.1.188:8080/admin.html`. Telefon w tej samej sieci skanuje go i otwiera panel.
- Kiosk działa na `localhost`, więc frontend nie zna adresu IP Pi. Nowy endpoint backendu `GET /address` (`addressEndpoint.ts`) zwraca `{host, ips}`: adresy IPv4 z `os.networkInterfaces()`, bez `127.0.0.1`, najpierw `wlan*`, potem `eth*`/`en*`. Nie dopisaliśmy tego do `/info`, bo ten woła `sudo` i skanuje Wi-Fi, więc jest wolny.
- Kod QR powstaje przy każdym wejściu na stronę ustawień, bo DHCP może zmienić adres. Port bierzemy z `location.port` (8080). Kod generuje biblioteka `qrcode`, ta sama co w module Spotify.
- Strona ustawień pokazuje **tylko** kod QR (520 px, na środku) z tytułem i adresem. Usunęliśmy z niej formularze „Album” (`photoUrl`) i „WIFI” (zapis sieci przez `POST /wifi`). Na ekranie OKO nie da się już ich zmienić. Docelowo przeniesiemy je do panelu administratora.
- `CommunicationController.saveWifi` nie jest teraz nigdzie używany. Zostaje do czasu przeniesienia Wi-Fi do panelu.
- Adres przez IP, a nie `nazwa.local` (mDNS), bo Android nie zawsze obsługuje `.local`.
- `.ctirc` wyklucza też `vite.config.ts`. Bez tego `ctix` dopisywał `export * from '../vite.config'` do `src/index.ts`.

**Weryfikacja**
- `tsc` dla frontendu i backendu oraz ESLint przechodzą. `/address` na działającym runnerze zwraca `{"host":"Hostia","ips":["192.168.1.188"]}`.

---

## 2026-12-08: Panel administratora jako `admin.html` we frontendzie

**Decyzje**
- Panel do wprowadzania danych to druga strona frontendu: `packages/frontend/admin.html` obok `index.html`. Jego kod jest w `packages/frontend/src/admin/`. Vite serwuje go na tym samym porcie co aplikację: `http://<ip-pi>:8080/admin.html` (działa też `/admin`).
- Najpierw był osobny pakiet `packages/admin` na porcie 8081, ale z niego zrezygnowaliśmy. Jedna aplikacja i jeden port są prostsze.
- Panel to zwykła strona responsywna na telefon lub laptop (menu z boku, na telefonie u góry). **Nie** dotyczy jej płótno 1080×1080 ani okrągły ekran.
- Panel łączy się z backendem pod adresem `http://<host strony>:2137/` (`src/admin/api.ts`), a nie `localhost`, bo działa na innym urządzeniu niż backend.
- Budowa: `AdminApp.ts` to szkielet (nagłówek, menu, sekcja wybrana w `#hash`). Listę sekcji trzymamy w `src/admin/views.ts`, a każda sekcja to komponent w `src/admin/views/`. Pierwsza sekcja, „Stan urządzenia” (`StatusView`), czyta `/info` i służy za wzór dla kolejnych formularzy.
- `src/admin/**` jest wykluczony z `ctix` (`.ctirc`), więc nie trafia do `src/index.ts`. Inaczej główna aplikacja ładowałaby komponenty panelu.

**Poprawka runnera (przy okazji)**
- Po zmianie `vite.config.ts` Vite restartuje serwer i woła `configureServer` ponownie, **zanim** zamknie stary serwer. Skutki: backend nie wstawał (port 2137 był zajęty), a zegar LED startował drugi raz (dwa procesy `led-consumer.py`).
- Rozwiązanie: serwer backendu i flaga zegara LED są w stanie procesu (`globalThis.__oko`) i po restarcie używamy ich ponownie. Odświeżana jest tylko aplikacja Express.

**Weryfikacja**
- `tsc --noEmit` dla frontendu i runnera oraz ESLint przechodzą. Tymczasowy serwer frontendu odpowiada 200 na `/`, `/admin.html`, `/admin` i moduły `src/admin`.
- Działający runner trzeba zrestartować (po wcześniejszych restartach Vite zostały w nim zajęte porty i dwa procesy LED).

**Do decyzji**
- Jakie dane wprowadzamy w panelu i gdzie je trzymamy w backendzie (np. plik JSON i endpointy `GET`/`POST`).
- Czy panel ma mieć hasło (jest dostępny dla całej sieci lokalnej).

---

## 2026-12-07: Frontend bez kompilacji (usunięty `dist`)

**Decyzja**
- Frontend, tak jak backend, uruchamiamy tylko z plików `.ts`. Vite (runner albo `npm run frontend`) serwuje je bezpośrednio z `src`.
- Usunięto zbudowany `packages/frontend/dist` (był w gicie), skrypt `build` frontendu, sekcję `build` w `vite.config.ts` i `express.static(frontend/dist)` w `createApp.ts`. Nic z tego nie korzystało, bo Chromium otwiera `localhost:8080`. Backend na 2137 serwował tylko starą wersję.
- `tsconfig.json` frontendu ma `noEmit: true`, a `dist` trafił do `.gitignore`.
- Skrypt `watch` (`ctix build` + `tsc --watch --noEmit`) zostaje, bo tylko generuje `index.ts` i sprawdza typy.

**Weryfikacja**
- `tsc --noEmit` dla backendu, frontendu i runnera przechodzi bez błędów. Działający runner odpowiada: 8080 → 200, `/src/main.ts` → 200, `/info` → 200.

---

## 2026-12-07: Aktualizacja TypeScript odłożona

**Wniosek**
- Obecnie: TypeScript 5.9.3, jedna zależność w głównym `package.json`, wspólna dla wszystkich pakietów.
- Najnowszy jest TS 7.0.2 (kompilator w Go), ale `typescript-eslint` 8.75.0 wymaga `typescript >=4.8.4 <6.1.0`. Najnowsza zgodna wersja to TS 6.0.3.
- Przy TS 6 i 7 trzeba poprawić `tsconfig.base.json`: `moduleResolution: "node"` i `baseUrl` są przestarzałe.
- Pakiet `typescript` nie jest potrzebny do uruchomienia aplikacji. Runner (Vite) i `tsx` usuwają typy przez esbuild bez sprawdzania typów. `tsc` służy tylko do typechecku, a aktualizacja TS dotyczy też zgodności z ESLintem.
- Typecheck na TS 5.9: backend, frontend i runner bez błędów. Spotify ma 1 błąd w `vite.config.ts:24`, który był już wcześniej.

**Decyzja**
- Na razie nie aktualizujemy. Wrócimy do tego, gdy `typescript-eslint` będzie obsługiwał TS 7.

---

## 2026-12-07: `run` i `run-dev` uruchamiają runnera

**Decyzja**
- `npm run run` (a więc `./run.sh`, autostart i skrót na pulpicie) oraz `npm run run-dev` uruchamiają teraz **runnera** (`npm run runner`) zamiast osobno `backend` i `frontend`. Rozstrzyga to pytanie z wpisu o module `runner`.
- Chromium uruchamiają nowe skrypty `chromium-kiosk` (dla `run`) i `chromium-window` (dla `run-dev`, zwykłe okno). Oba czekają 5 s na start serwera.
- Stare skrypty `backend`, `frontend` i `frontend-dev` zostają do ręcznego użycia.

**Weryfikacja**
- Po uruchomieniu runnera działały: frontend (8080 → 200), backend (`/info` na 2137) i proces `led-consumer.py`.
- Sprawdzono, że ścieżki w backendzie nie zależą od katalogu roboczego (`Pixels.ts`, `light.ts`, `createApp.ts` liczą je z `import.meta.url`).

---

## 2026-12-07: `sudo` bez hasła (czarny ekran po starcie)

**Wniosek**
- Czarny ekran po starcie: backend woła `sudo` przez `execSync` (`/info`, `/wifi`, `/light`, `/shutdown`, `/upgrade`). Użytkownik wymagał hasła do `sudo`, więc proces Node blokował się na pytaniu o hasło i backend nie odpowiadał.

**Decyzja**
- Dodano `npm run sudo-nopasswd`. Tworzy `/etc/sudoers.d/010_oko-nopasswd` z `$USER ALL=(ALL) NOPASSWD: ALL` i przed instalacją sprawdza plik przez `visudo -cf`. To ten sam model co domyślny Raspberry Pi OS.
- Nie zawężamy uprawnień do wybranych komend, bo `sudo python3 brightness.py` i tak pozwala uruchomić dowolny kod jako root.
- Krok dochodzi do listy instalacji na czystym Pi.

---

## 2026-12-07: Instalacja OKO na tym Raspberry Pi

**Stan urządzenia:** ekran DSI 720×720 (overlay był już w `config.txt`), podświetlenie `/sys/class/backlight/11-0045`. Brak ekranu USB 1080.

**Wykonano**
- `install-python`: venv `~/ws281env` z `pi5neo` 1.1.0 i `spidev` 3.8 dla paska LED.
- `create-shortcut`: `~/Desktop/oko.desktop`.
- `add-autostart`: `~/.config/labwc/autostart` uruchamia `./run.sh`, czyli nadal stary tryb (`backend` + `frontend` w kiosku), nie runnera.
- Włączono SPI (`raspi-config nonint do_spi 0`, co dodało `dtparam=spi=on`), bo `led-consumer.py` używa `/dev/spidev0.0`. Kopia zapasowa: `/boot/firmware/config.txt.bak-oko`. **Wymaga restartu.**

**Wnioski**
- Wcześniejsze „Clock not working” wynikało z braku `~/ws281env` (i SPI), a nie z zajętego paska LED.
- Instalacja na czystym Pi to: `prepare.sh`, `npm install`, `install-dsi-4` (tylko ekran 720), `install-python`, włączenie SPI, `create-shortcut`, `add-autostart`. Warto to kiedyś zebrać w jeden skrypt.

---

## 2026-12-07: Moduł `runner`, czyli backend i frontend w jednym procesie Vite

**Decyzje**
- Nowy pakiet `packages/runner` (`@wojciechjerzy/oko-runner`). Uruchamiamy go przez `npm run runner`.
- Runner to serwer Vite z `root` ustawionym na `packages/frontend`. Serwuje frontend z HMR na porcie **8080**.
- Plugin `oko-backend` w `packages/runner/vite.config.ts`:
  - ładuje `backend/src/createApp.ts` przez `server.ssrLoadModule`, więc Vite sam kompiluje TypeScript i `tsx` nie jest potrzebny;
  - wystawia backend na tym samym porcie co dotąd (**2137**), więc frontend nie wymagał zmian (URL-e `http://localhost:2137/...` zostały);
  - po zmianie pliku w `backend/src` przeładowuje aplikację Express bez restartu Vite. Jeśli nowy kod się wysypie, działa dalej poprzednia wersja;
  - zegar LED (`startPixelClock`) startuje tylko raz i nie jest przeładowywany, bo steruje sprzętem i procesem Pythona.
- Refaktor backendu: `createApp.ts` buduje aplikację Express bez `listen`, a `startPixelClock.ts` uruchamia zegar LED. `index.ts` korzysta z obu, więc `npm run backend` działa jak wcześniej.
- Ścieżki zależne od katalogu roboczego zamieniono na bezwzględne (przez `import.meta.url`): `brightness.py` w `light.ts` i `frontend/dist` w `createApp.ts`. Bez tego nie działałyby po uruchomieniu z runnera.

**Do decyzji później**
- Czy `run` i `run-dev` (kiosk i autostart) mają przejść na runnera zamiast `backend` + `frontend`?
- Opcjonalnie: backend pod prefiksem `/api` na porcie 8080 (jeden port, względne URL-e we frontendzie).

---

## 2026-12-07: Cel projektu i obsługiwane ekrany

**Ustalenia**
- OKO wyświetla ciekawe treści na **okrągłym ekranie**.
- Obsługujemy dwa ekrany:
  - **720×720**, czyli Waveshare DSI 4" (`npm run install-dsi-4`). Jasność ustawia się przez `/sys/class/backlight`.
  - **1080×1080**, czyli większy ekran USB Waveshare (VID:PID `0712:000a`). Jasność ustawia `packages/backend/brightness.py`, który wysyła pakiety USB.
- Backend (`light.ts`) sam wykrywa, którą metodę ustawiania jasności zastosować (`lsusb`, a w drugiej kolejności `/sys/class/backlight`).

**Wnioski (jak frontend radzi sobie z rozdzielczością)**
- Interfejs projektujemy na **płótnie 1080×1080 px**. `Root` ma stałe 1080×1080 i jest skalowany przez `scale: calc(var(--size) / 1080)`. `main.ts` ustawia `--size` na `min(innerWidth, innerHeight)`.
- Na ekranie 720×720 całość jest więc pomniejszana do 2/3. Nowe widoki projektujemy w układzie współrzędnych 1080×1080, ze środkiem w (540, 540) i promieniem 540. Treść musi mieścić się w okręgu, bo narożniki kwadratu są niewidoczne.

---

## 2026-12-07: Skrypt `run-dev` (przeglądarka bez kiosku)

**Decyzja**
- Dodano `npm run run-dev`. Działa jak `run`, ale otwiera Chromium w zwykłym oknie, bez `--kiosk`. Okno można zamknąć, a DevTools są dostępne.
- Pomocniczy skrypt `frontend-dev` jest kopią `frontend` bez flagi `--kiosk`. Reszta flag Chromium została bez zmian.

---

## 2026-12-07: Start współpracy z Claude

**Decyzje**
- Komunikacja i dokumentacja są po polsku.
- Wnioski i decyzje zapisujemy w tym pliku (`DECYZJE.md`). `CLAUDE.md` odsyła do niego kolejne sesje.

**Stan projektu na start (rozpoznanie)**
- Monorepo npm workspaces, Node 24 (instalowany przez `prepare.sh` z NVM), TypeScript i ESLint.
- Sprzęt: Raspberry Pi 5 z ekranem dotykowym Waveshare DSI 4" (`npm run install-dsi-4`) i paskiem LED WS281x (44 piksele, Python `pi5neo` w `~/ws281env`).
- `packages/backend`: Express 5 uruchamiany przez `tsx`, port **2137**. Endpointy: `/info`, `/light`, `/shutdown`, `/upgrade`, `/photo`, `/wifi` (GET i POST), `/wifis`. Serwuje też `../frontend/dist`. Startuje `PixelClock`. Obok są skrypty Pythona: `led-consumer.py` i `brightness.py`.
- `packages/frontend`: Lit 3 i Vite, port **8080**, wyświetlany w Chromium w trybie kiosk. Moduły: clock, photo, spotify, moon/cats, brightness, settings.
- `packages/spotify`: osobna aplikacja Vite z `backend.php`, do autoryzacji Spotify.
- Uruchamianie: `./run.sh`, czyli `npm run run` (backend i frontend z Chromium). Są też skrypty `create-shortcut` i `add-autostart` (labwc).
- Historia gita: 108 commitów, wszystkie z opisem „update”.

**Otwarte kwestie / do rozważenia**
- Bardziej opisowe komunikaty commitów, żeby historia służyła za dokumentację.
- `@types/cors` i `@types/express` są w `dependencies` roota. Lepiej pasują do `devDependencies` backendu.
