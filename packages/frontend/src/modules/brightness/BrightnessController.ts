import {CommunicationController} from "../../CommunicationController";
import {State} from "../../State";
import {Data} from "../../Data";

interface SunData {
    sunriseMinutes: number; // minutes since midnight
    sunsetMinutes: number;
}

/** Ustawienia jasności z panelu administratora (`backend/src/config/brightnessConfig.ts`). */
export type BrightnessConfig = {
    /** true: jasność według pory dnia; false: obowiązuje `value`. */
    auto: boolean;
    value: number;
    /** Po dotknięciu 100% przez tyle sekund bez dotyku; 0 wyłącza. */
    wakeSeconds: number;
};

const DEFAULT_WAKE_SECONDS = 10;
/** Zdarzenia, które liczą się jako interakcja z ekranem. */
const INTERACTION_EVENTS = ["pointerdown", "touchstart", "keydown", "wheel"] as const;

/** Co ile przeliczamy jasność automatyczną. */
const AUTO_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Jasność ekranu OKO. Tryb ustawia panel administratora: ekran nasłuchuje ustawień `brightness`
 * wstrzymanym żądaniem (`GET /config/brightness/wait`), więc zmiana działa od razu.
 * - auto: jasność z krzywej dnia (wschód/zachód słońca), przeliczana co 10 min,
 * - ręcznie: wartość z suwaka.
 * Po każdej interakcji ekran rozjaśnia się do 100%, a po `wakeSeconds` bez interakcji
 * wraca do swojej jasności.
 */
export class BrightnessController {
    private sunData: SunData | null = null;
    private lastFetchDate: string | null = null;
    private readonly state: State;
    private readonly communication: CommunicationController;
    /** null, dopóki backend nie odpowie; do tego czasu działa tryb automatyczny. */
    config: BrightnessConfig | null = null;
    /** Ostatnia wartość wysłana do `/light`, żeby nie wołać skryptu bez potrzeby. */
    private sent: number | undefined;
    /** Jasność z ustawień (auto albo suwak), do której ekran wraca po bezczynności. */
    private normal: number | undefined;
    /** true przez `wakeSeconds` po ostatniej interakcji: ekran świeci na 100%. */
    private awake = false;
    private wakeTimer: number | undefined;

    constructor({communicationController, state, data}: {
        communicationController: CommunicationController,
        state: State,
        data: Data
    }) {
        this.state = state;
        this.communication = communicationController;

        this.state.brightness.addListener(value => {
            data.brightness = value;
            localStorage.setItem("data", JSON.stringify(data));
        });

        setInterval(() => {
            if (this.config?.auto !== false) void this.apply();
        }, AUTO_INTERVAL_MS);
        for (const type of INTERACTION_EVENTS) {
            // capture + passive: widzimy każdą interakcję, nie blokując ani nie zmieniając jej obsługi.
            window.addEventListener(type, () => this.wake(), {capture: true, passive: true});
        }

        void this.apply();
        void this.listen();
    }

    /** Interakcja z ekranem: 100% teraz, powrót do swojej jasności po `wakeSeconds` bez interakcji. */
    private wake() {
        const wakeSeconds = this.config?.wakeSeconds ?? DEFAULT_WAKE_SECONDS;
        if (wakeSeconds <= 0) return;
        window.clearTimeout(this.wakeTimer);
        this.wakeTimer = window.setTimeout(() => {
            this.awake = false;
            void this.send();
        }, wakeSeconds * 1000);
        if (!this.awake) {
            this.awake = true;
            void this.send();
        }
    }

    private async listen() {
        let version = -1;
        for (; ;) {
            try {
                const response = await this.communication.waitForConfig<BrightnessConfig>("brightness", version);
                if (response.version !== version) {
                    version = response.version;
                    this.config = response.config;
                    await this.apply();
                }
            } catch (error) {
                console.warn("Brightness: settings not available, retrying", error);
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
        }
    }

    /** Ręczna zmiana z suwaka na ekranie OKO: zapisuje tryb ręczny w backendzie (jak w panelu). */
    async setManual(value: number) {
        // Pozostałe ustawienia (np. wakeSeconds) zostają bez zmian.
        const wakeSeconds = this.config?.wakeSeconds ?? DEFAULT_WAKE_SECONDS;
        await this.communication.saveConfig("brightness", {auto: false, value, wakeSeconds});
    }

    /** Przelicza jasność z ustawień (auto albo suwak) i wysyła ją, chyba że ekran jest rozjaśniony. */
    private async apply() {
        if (this.config && this.config.wakeSeconds <= 0 && this.awake) {
            // Rozjaśnianie wyłączone w panelu w trakcie rozjaśnienia: kończymy je od razu.
            window.clearTimeout(this.wakeTimer);
            this.awake = false;
        }
        this.normal = this.config && !this.config.auto
            ? this.config.value
            : await this.getBrightness(Date.now());
        this.state.brightness.value = this.normal;
        await this.send();
    }

    private async send() {
        if (this.normal === undefined) return;
        const value = this.awake ? 100 : this.normal;
        if (this.sent !== value) {
            this.sent = value;
            try {
                await this.communication.setBrightness(value);
            } catch (error) {
                this.sent = undefined;
                console.warn("Brightness not set", error);
            }
        }
    }

    async getBrightness(timestampMs: number): Promise<number> {
        await this.ensureSunData();
        return this.calculateBrightness(timestampMs);
    }

    private async ensureSunData(): Promise<void> {
        const today = new Date().toDateString();
        if (this.lastFetchDate === today && this.sunData !== null) return;

        try {
            const coords = await this.getCoords();
            const data = await this.fetchSunriseSunset(coords.latitude, coords.longitude);
            const sunrise = new Date(data.results.sunrise);
            const sunset = new Date(data.results.sunset);
            this.sunData = {
                sunriseMinutes: sunrise.getHours() * 60 + sunrise.getMinutes(),
                sunsetMinutes: sunset.getHours() * 60 + sunset.getMinutes(),
            };
            this.lastFetchDate = today;
        } catch {
            // fallback: 6:00 sunrise, 20:00 sunset
            this.sunData = {sunriseMinutes: 6 * 60, sunsetMinutes: 20 * 60};
        }
    }

    private getCoords(): Promise<GeolocationCoordinates> {
        return new Promise((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(p => resolve(p.coords), reject, {timeout: 5000})
        );
    }

    private async fetchSunriseSunset(lat: number, lng: number) {
        const res = await fetch(
            `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&formatted=0`
        );
        if (!res.ok) throw new Error("sunrise-sunset API error");
        return (await res.json()) as { results: { sunrise: string; sunset: string } };
    }

    calculateBrightness(timestampMs: number): number {
        const {sunriseMinutes, sunsetMinutes} = this.sunData ?? {sunriseMinutes: 6 * 60, sunsetMinutes: 20 * 60};

        const solarNoonMinutes = (sunriseMinutes + sunsetMinutes) / 2;
        const date = new Date(timestampMs);
        const currentMinutes = date.getHours() * 60 + date.getMinutes();

        // cosine curve: 100% at solar noon, 0% at midnight (12h away from noon)
        const diffMinutes = currentMinutes - solarNoonMinutes;
        const halfDayMinutes = 12 * 60;
        const angle = (diffMinutes / halfDayMinutes) * Math.PI;

        return Math.round(Math.max(0, Math.min(100, ((Math.cos(angle) + 1) / 2) * 100)));
    }
}
