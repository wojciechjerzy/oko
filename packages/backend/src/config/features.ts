import {photosConfig} from "./photosConfig.js";
import {brightnessConfig} from "./brightnessConfig.js";
import {analogClockConfig} from "./analogClockConfig.js";

export type ConfigFeature<T extends object> = {
    defaults: T;
    /**
     * Sprawdza dane z formularza panelu i zwraca ustawienia do zapisania.
     * Przy błędnych danych rzuca `ConfigError` z komunikatem dla użytkownika.
     */
    validate(body: Record<string, unknown>): Promise<{ config: T, message: string }>;
};

/**
 * Funkcje OKO, które można skonfigurować w panelu administratora.
 * Nowa funkcja: plik `<nazwa>Config.ts` (wzór: `photosConfig.ts`) i wpis poniżej.
 * Nazwa wpisu to nazwa pliku w `config/` i część adresu `/config/<nazwa>`.
 */
export const features = {
    photos: photosConfig,
    brightness: brightnessConfig,
    analogClock: analogClockConfig
} satisfies Record<string, ConfigFeature<object>>;

export type FeatureName = keyof typeof features;

export function isFeatureName(name: string): name is FeatureName {
    return Object.hasOwn(features, name);
}
