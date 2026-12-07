# OKO: dziennik wniosków i decyzji

Tu zapisujemy ustalenia, decyzje i wnioski z pracy nad projektem. Najnowsze wpisy są na górze.
Format wpisu: data, czego dotyczy, decyzja lub wniosek i krótkie uzasadnienie.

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
