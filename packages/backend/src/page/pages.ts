/**
 * Strony ekranu OKO, które można włączyć z panelu administratora.
 * Identyfikatory muszą zgadzać się z typem `Page` we frontendzie (`frontend/src/Page.ts`).
 */
export const PAGES = [
    {id: "clock", label: "Zegar cyfrowy", icon: "🕒"},
    {id: "analogClock", label: "Zegar analogowy", icon: "🕰️"},
    {id: "spotify", label: "Spotify", icon: "🎵"},
    {id: "photos", label: "Zdjęcia", icon: "📷"},
    {id: "moon", label: "Księżyc", icon: "🌝"},
    {id: "cat", label: "Kot", icon: "🐱"},
    {id: "fireplace", label: "Kominek", icon: "🔥"},
    {id: "settings", label: "Ustawienia", icon: "⚙️"},
    {id: "brightness", label: "Jasność", icon: "🔆"}
] as const;

export type PageId = typeof PAGES[number]["id"];

export function isPageId(value: unknown): value is PageId {
    return PAGES.some(p => p.id === value);
}
