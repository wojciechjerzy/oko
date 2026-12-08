import {ConfigError} from "./ConfigError.js";
import type {ConfigFeature} from "./features.js";

/** Cyfry na tarczy: wszystkie (1–12), co trzy (12, 3, 6, 9) albo żadne. */
export type Numerals = "all" | "quarters" | "none";
const NUMERALS: Numerals[] = ["all", "quarters", "none"];

/** Kolory w formacie #rrggbb. */
export type AnalogClockConfig = {
    numerals: Numerals;
    /** Tarcza, czyli całe okrągłe tło zegara. */
    dialColor: string;
    /** Linie pomocnicze (kreski godzinowe i minutowe) oraz cyfry. */
    tickColor: string;
    hourHandColor: string;
    minuteHandColor: string;
    /** Sekundnik (i kapsel na środku). */
    secondHandColor: string;
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const LABELS: Record<Exclude<keyof AnalogClockConfig, "numerals">, string> = {
    dialColor: "Kolor tarczy",
    tickColor: "Kolor linii pomocniczych",
    hourHandColor: "Kolor wskazówki godzinowej",
    minuteHandColor: "Kolor wskazówki minutowej",
    secondHandColor: "Kolor sekundnika"
};

export const analogClockConfig: ConfigFeature<AnalogClockConfig> = {
    defaults: {
        numerals: "none",
        dialColor: "#000000",
        tickColor: "#ffffff",
        hourHandColor: "#ffffff",
        minuteHandColor: "#ffffff",
        secondHandColor: "#ff5a36"
    },

    async validate(body) {
        const config = {...analogClockConfig.defaults};
        const numerals = body.numerals ?? config.numerals;
        if (!NUMERALS.includes(numerals as Numerals)) {
            throw new ConfigError("Cyfry: wybierz „wszystkie”, „co trzy” albo „żadne”.");
        }
        config.numerals = numerals as Numerals;
        for (const key of Object.keys(LABELS) as (keyof typeof LABELS)[]) {
            const color = String(body[key] ?? config[key]).trim();
            if (!HEX_COLOR.test(color)) {
                throw new ConfigError(`${LABELS[key]} musi mieć postać #rrggbb, np. #1a2b3c.`);
            }
            config[key] = color.toLowerCase();
        }
        return {config, message: "Zapisano ustawienia zegara."};
    }
};
