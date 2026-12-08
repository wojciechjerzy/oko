import {html, type TemplateResult} from "lit";
import "./views/StatusView";
import "./views/PageView";
import "./views/BrightnessView";
import "./views/AnalogClockView";
import "./views/PhotosView";
import "./views/SpotifyView";

/**
 * Lista sekcji panelu. Nowy formularz do wprowadzania danych dodajemy tak:
 * 1. tworzymy komponent w `src/views/` (wzór: `StatusView.ts`),
 * 2. importujemy go wyżej i dopisujemy wpis poniżej.
 *
 * Każda funkcja OKO ma własną sekcję z osobnym formularzem i własnymi ustawieniami
 * w backendzie (`/config/<nazwa>`, wzór: `PhotosView.ts`).
 */
export type AdminView = {
    id: string;
    label: string;
    render: () => TemplateResult;
};

export const views: AdminView[] = [
    {id: "status", label: "Stan urządzenia", render: () => html`<status-view></status-view>`},
    {id: "page", label: "Strona ekranu", render: () => html`<page-view></page-view>`},
    {id: "brightness", label: "Jasność", render: () => html`<brightness-view></brightness-view>`},
    {id: "analogClock", label: "Zegar analogowy", render: () => html`<analog-clock-view></analog-clock-view>`},
    {id: "photos", label: "Album Google", render: () => html`<photos-view></photos-view>`},
    {id: "spotify", label: "Spotify", render: () => html`<spotify-view></spotify-view>`}
];
