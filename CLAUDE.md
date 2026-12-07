# OKO

- Rozmawiamy i piszemy dokumentację po polsku.
- Wszystkie wnioski i decyzje dopisuj do `DECYZJE.md` (najnowsze na górze, z datą).
- Przed pracą przeczytaj `DECYZJE.md`, żeby znać wcześniejsze ustalenia.
- OKO wyświetla ciekawe treści na **okrągłym** ekranie: 720×720 (Waveshare DSI 4") albo 1080×1080 (ekran USB Waveshare, jasność ustawia `brightness.py`).
- Frontend projektujemy na płótnie 1080×1080, które skaluje się do rozmiaru ekranu. Treść musi mieścić się w okręgu (środek 540,540, promień 540).
- Projekt działa na Raspberry Pi 5 z paskiem LED WS281x. Backend: Express na porcie 2137. Frontend: Lit i Vite na porcie 8080, w Chromium w trybie kiosk.
- Panel administratora do wprowadzania danych: `packages/frontend/admin.html` i kod w `src/admin/` (ten sam Vite, port 8080, adres `/admin.html`). To zwykła strona na telefon lub laptop, nie okrągły ekran.
