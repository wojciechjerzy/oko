import {css, html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "brightness-view": BrightnessView;
    }
}

/** Ustawienia jasności, zgodne z `backend/src/config/brightnessConfig.ts`. */
type BrightnessConfig = {
    auto: boolean;
    value: number;
    /** Po dotknięciu 100% przez tyle sekund bez dotyku; 0 wyłącza. */
    wakeSeconds: number;
};

type Status = { kind: "ok" | "error" | "muted", text: string } | undefined;

/**
 * Jasność ekranu OKO: „Auto” (według pory dnia, jak dotąd) albo wartość z suwaka,
 * oraz czas rozjaśnienia do 100% po dotknięciu ekranu.
 * Każda zmiana od razu trafia do backendu (`PUT /config/brightness`), a ekran OKO czeka na nią
 * wstrzymanym żądaniem, więc jasność zmienia się natychmiast.
 */
@customElement("brightness-view")
export class BrightnessView extends LitElement {

    static styles = [viewStyles, css`
        .row {
            display: flex;
            align-items: center;
            gap: 16px;
        }

        .checkbox {
            flex-direction: row;
            align-items: center;
            gap: 10px;
            cursor: pointer;
        }

        input[type="checkbox"] {
            width: 22px;
            height: 22px;
            accent-color: var(--accent);
        }

        input[type="range"] {
            flex: 1;
            padding: 0;
            accent-color: var(--accent);
        }

        input[type="range"]:disabled {
            opacity: 0.4;
        }

        input[type="number"] {
            width: 90px;
        }

        .value {
            min-width: 56px;
            text-align: right;
            font-size: 20px;
            font-variant-numeric: tabular-nums;
        }
    `];

    @state()
    accessor config: BrightnessConfig | undefined;

    /** Wartość suwaka podczas przeciągania (przed zapisem). */
    @state()
    accessor dragValue: number | undefined;

    @state()
    accessor status: Status;

    connectedCallback() {
        super.connectedCallback();
        void this.load();
    }

    async load() {
        try {
            this.config = await api.getConfig<BrightnessConfig>("brightness");
        } catch (e) {
            this.status = {kind: "error", text: `Nie udało się wczytać ustawień: ${(e as Error).message}`};
        }
    }

    async save(config: BrightnessConfig) {
        const previous = this.config;
        this.config = config;
        try {
            const result = await api.saveConfig("brightness", config);
            this.config = result.config;
            this.status = {kind: "ok", text: result.message};
        } catch (e) {
            this.config = previous;
            this.status = {kind: "error", text: (e as Error).message};
        } finally {
            this.dragValue = undefined;
        }
    }

    render() {
        const config = this.config;
        return html`
            <h2>Jasność</h2>
            <p class="lead">Jasność ekranu OKO. Zmiana działa od razu.</p>
            <div class="card">
                ${config ? html`
                    <form @submit=${(e: Event) => e.preventDefault()}>
                        <label class="checkbox">
                            <input type="checkbox"
                                   .checked=${config.auto}
                                   @change=${(e: Event) => this.save({...config, auto: (e.target as HTMLInputElement).checked})}/>
                            Auto
                        </label>
                        <span class="hint">
                            ${config.auto
                                    ? "OKO samo ustawia jasność według pory dnia: najjaśniej w południe, najciemniej w nocy."
                                    : "Obowiązuje jasność z suwaka."}
                        </span>
                        <div class="row">
                            <input type="range"
                                   min="0"
                                   max="100"
                                   step="1"
                                   aria-label="Jasność"
                                   .value=${String(this.dragValue ?? config.value)}
                                   ?disabled=${config.auto}
                                   @input=${(e: Event) => this.dragValue = Number((e.target as HTMLInputElement).value)}
                                   @change=${(e: Event) => this.save({...config, value: Number((e.target as HTMLInputElement).value)})}/>
                            <span class="value ${config.auto ? "muted" : ""}">${this.dragValue ?? config.value}%</span>
                        </div>
                        <label>
                            Rozjaśnienie po dotknięciu
                            <span class="row">
                                <input type="number"
                                       min="0"
                                       max="3600"
                                       step="1"
                                       inputmode="numeric"
                                       .value=${String(config.wakeSeconds)}
                                       @change=${(e: Event) => this.save({...config, wakeSeconds: Number((e.target as HTMLInputElement).value)})}/>
                                <span>s</span>
                            </span>
                            <span class="hint">
                                Po dotknięciu ekran świeci na 100%, a po tylu sekundach bez dotyku wraca do swojej jasności.
                                0 wyłącza rozjaśnianie.
                            </span>
                        </label>
                    </form>
                ` : html`<p class="muted">Wczytuję…</p>`}
                ${this.status ? html`<p class=${this.status.kind}>${this.status.text}</p>` : ""}
            </div>
        `;
    }
}
