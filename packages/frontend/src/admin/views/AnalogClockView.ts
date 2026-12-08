import {css, html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "analog-clock-view": AnalogClockView;
    }
}

type Numerals = "all" | "quarters" | "none";

/** Ustawienia zegara analogowego, zgodne z `backend/src/config/analogClockConfig.ts`. */
type AnalogClockConfig = {
    numerals: Numerals;
    dialColor: string;
    tickColor: string;
    hourHandColor: string;
    minuteHandColor: string;
    secondHandColor: string;
};

type ColorKey = Exclude<keyof AnalogClockConfig, "numerals">;

const DEFAULTS: AnalogClockConfig = {
    numerals: "none",
    dialColor: "#000000",
    tickColor: "#ffffff",
    hourHandColor: "#ffffff",
    minuteHandColor: "#ffffff",
    secondHandColor: "#ff5a36"
};

const NUMERAL_OPTIONS: { value: Numerals, label: string }[] = [
    {value: "all", label: "Wszystkie"},
    {value: "quarters", label: "Co trzy"},
    {value: "none", label: "Żadne"}
];

const COLORS: { key: ColorKey, label: string }[] = [
    {key: "dialColor", label: "Tarcza"},
    {key: "tickColor", label: "Linie pomocnicze i cyfry"},
    {key: "hourHandColor", label: "Wskazówka godzinowa"},
    {key: "minuteHandColor", label: "Wskazówka minutowa"},
    {key: "secondHandColor", label: "Sekundnik"}
];

type Status = { kind: "ok" | "error" | "muted", text: string } | undefined;

/**
 * Wygląd zegara analogowego: cyfry i kolory. Każda zmiana zapisuje się od razu
 * (`PUT /config/analogClock`), a ekran OKO dostaje ją wstrzymanym żądaniem.
 */
@customElement("analog-clock-view")
export class AnalogClockView extends LitElement {

    static styles = [viewStyles, css`
        fieldset {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin: 0;
            padding: 0;
            border: none;
        }

        legend {
            margin-bottom: 8px;
            font-weight: 500;
        }

        .choice {
            flex-direction: row;
            align-items: center;
            gap: 8px;
            padding: 8px 14px;
            border: 1px solid var(--border);
            border-radius: 8px;
            font-weight: 400;
            cursor: pointer;
        }

        .choice:has(input:checked) {
            border-color: var(--accent);
        }

        .choice input {
            accent-color: var(--accent);
        }

        .colors {
            display: grid;
            grid-template-columns: 1fr auto;
            align-items: center;
            gap: 12px 16px;
        }

        .colors label {
            display: contents;
            font-weight: 400;
        }

        input[type="color"] {
            width: 64px;
            height: 40px;
            padding: 2px;
            cursor: pointer;
        }
    `];

    @state()
    accessor config: AnalogClockConfig | undefined;

    @state()
    accessor status: Status;

    connectedCallback() {
        super.connectedCallback();
        void this.load();
    }

    async load() {
        try {
            this.config = {...DEFAULTS, ...await api.getConfig<AnalogClockConfig>("analogClock")};
        } catch (e) {
            this.status = {kind: "error", text: `Nie udało się wczytać ustawień: ${(e as Error).message}`};
        }
    }

    async save(config: AnalogClockConfig) {
        const previous = this.config;
        this.config = config;
        try {
            const result = await api.saveConfig("analogClock", config);
            this.config = result.config;
            this.status = {kind: "ok", text: result.message};
        } catch (e) {
            this.config = previous;
            this.status = {kind: "error", text: (e as Error).message};
        }
    }

    render() {
        const config = this.config;
        return html`
            <h2>Zegar analogowy</h2>
            <p class="lead">Wygląd zegara analogowego. Zmiana działa od razu.</p>
            <div class="card">
                ${config ? html`
                    <form @submit=${(e: Event) => e.preventDefault()}>
                        <fieldset>
                            <legend>Cyfry</legend>
                            ${NUMERAL_OPTIONS.map(option => html`
                                <label class="choice">
                                    <input type="radio"
                                           name="numerals"
                                           .checked=${config.numerals === option.value}
                                           @change=${() => this.save({...config, numerals: option.value})}/>
                                    ${option.label}
                                </label>
                            `)}
                        </fieldset>
                        <div class="colors">
                            ${COLORS.map(color => html`
                                <label>
                                    <span>${color.label}</span>
                                    <input type="color"
                                           .value=${config[color.key]}
                                           @change=${(e: Event) => this.save({...config, [color.key]: (e.target as HTMLInputElement).value})}/>
                                </label>
                            `)}
                        </div>
                        <div class="actions">
                            <button type="button" @click=${() => this.save({...DEFAULTS})}>Przywróć domyślne</button>
                        </div>
                    </form>
                ` : html`<p class="muted">Wczytuję…</p>`}
                ${this.status ? html`<p class=${this.status.kind}>${this.status.text}</p>` : ""}
            </div>
        `;
    }
}
