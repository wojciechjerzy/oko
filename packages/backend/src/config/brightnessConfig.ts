import {ConfigError} from "./ConfigError.js";
import type {ConfigFeature} from "./features.js";

export type BrightnessConfig = {
    /** true: ekran OKO sam ustawia jasność według pory dnia; false: obowiązuje `value`. */
    auto: boolean;
    /** Jasność ręczna w procentach (0–100). */
    value: number;
    /**
     * Po dotknięciu ekran rozjaśnia się do 100% i wraca do swojej jasności po tylu sekundach
     * bez dotyku. 0 wyłącza rozjaśnianie.
     */
    wakeSeconds: number;
};

const MAX_WAKE_SECONDS = 3600;

export const brightnessConfig: ConfigFeature<BrightnessConfig> = {
    defaults: {auto: true, value: 100, wakeSeconds: 10},

    async validate(body) {
        if (typeof body.auto !== "boolean") {
            throw new ConfigError("Brak przełącznika „auto”.");
        }
        const value = Number(body.value);
        if (!Number.isFinite(value) || value < 0 || value > 100) {
            throw new ConfigError("Jasność musi być liczbą od 0 do 100.");
        }
        const wakeSeconds = Number(body.wakeSeconds ?? brightnessConfig.defaults.wakeSeconds);
        if (!Number.isFinite(wakeSeconds) || wakeSeconds < 0 || wakeSeconds > MAX_WAKE_SECONDS) {
            throw new ConfigError(`Czas rozjaśnienia musi być liczbą sekund od 0 do ${MAX_WAKE_SECONDS}.`);
        }
        const config = {auto: body.auto, value: Math.round(value), wakeSeconds: Math.round(wakeSeconds)};
        const mode = config.auto ? "Jasność automatyczna" : `Jasność ręczna: ${config.value}%`;
        const wake = config.wakeSeconds > 0
            ? `po dotknięciu 100% przez ${config.wakeSeconds} s`
            : "bez rozjaśniania po dotknięciu";
        return {config, message: `${mode}, ${wake}.`};
    }
};
