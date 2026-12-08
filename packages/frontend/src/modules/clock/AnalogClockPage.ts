import {css, html, LitElement, svg} from 'lit';
import {customElement} from 'lit/decorators.js';
import {consume} from "@lit-labs/context";
import {type ApplicationContext, applicationContext} from "../../ApplicationContext";

declare global {
    interface HTMLElementTagNameMap {
        "analog-clock-page": AnalogClockPage;
    }
}

/** Środek płótna 1080×1080. */
const C = 540;
/** Zewnętrzny promień tarczy: mniej niż 440, więc pas menu przy krawędzi (440–540) jej nie zasłania. */
const R = 430;

/** Ustawienia zegara z panelu administratora (`backend/src/config/analogClockConfig.ts`). */
export type AnalogClockConfig = {
    /** Cyfry: wszystkie (1–12), co trzy (12, 3, 6, 9) albo żadne. */
    numerals: "all" | "quarters" | "none";
    dialColor: string;
    /** Linie pomocnicze (kreski) i cyfry. */
    tickColor: string;
    hourHandColor: string;
    minuteHandColor: string;
    secondHandColor: string;
};

const DEFAULT_CONFIG: AnalogClockConfig = {
    numerals: "none",
    dialColor: "#000000",
    tickColor: "#ffffff",
    hourHandColor: "#ffffff",
    minuteHandColor: "#ffffff",
    secondHandColor: "#ff5a36"
};

/** Promień, na którym stoją środki cyfr (wewnątrz kresek godzinowych, które zaczynają się na R − 45). */
const NUMERAL_RADIUS = R - 110;

/** Cyfra godziny `hour` (1–12) na tarczy. */
function numeral(hour: number) {
    const a = hour * 30 * Math.PI / 180;
    return svg`<text class="numeral" x=${C + Math.sin(a) * NUMERAL_RADIUS} y=${C - Math.cos(a) * NUMERAL_RADIUS}>${hour}</text>`;
}

/** Kreska tarczy pod kątem `index · 6°` (0 = godzina 12), od promienia `from` do `to`. */
function tick(index: number, from: number, to: number, className: string) {
    const a = index * 6 * Math.PI / 180;
    const x = (r: number) => C + Math.sin(a) * r;
    const y = (r: number) => C - Math.cos(a) * r;
    return svg`<line class=${className} x1=${x(from)} y1=${y(from)} x2=${x(to)} y2=${y(to)}/>`;
}

/**
 * Zegar analogowy na okrągły ekran: 60 kresek minutowych, grubsze kreski godzinowe,
 * wskazówki godzinowa, minutowa i płynny sekundnik.
 * Wskazówki obraca `requestAnimationFrame` (tylko atrybut `transform`), bez przerysowywania komponentu.
 * Cyfry oraz kolory tarczy, linii pomocniczych i wskazówek ustawia panel administratora
 * (ustawienia `analogClock`).
 */
@customElement("analog-clock-page")
export class AnalogClockPage extends LitElement {

    static template({clazz}: { clazz: string }) {
        return html`<analog-clock-page class=${clazz}></analog-clock-page>`;
    }

    static styles = css`
        svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }

        line {
            stroke-linecap: round;
        }

        .dial {
            fill: var(--dial);
        }

        .minuteTick {
            stroke: color-mix(in srgb, var(--ticks) 45%, transparent);
            stroke-width: 3;
        }

        .hourTick {
            stroke: var(--ticks);
            stroke-width: 8;
        }

        .numeral {
            fill: var(--ticks);
            font-size: 80px;
            font-weight: 500;
            text-anchor: middle;
            dominant-baseline: central;
        }

        .hourHand {
            stroke: var(--hour);
            stroke-width: 18;
        }

        .minuteHand {
            stroke: var(--minute);
            stroke-width: 11;
        }

        .secondHand {
            stroke: var(--second);
            stroke-width: 4;
        }

        .cap {
            fill: var(--second);
        }

        .capDot {
            fill: var(--dial);
        }
    `;

    /**
     * `declare`: bez inicjalizacji w konstruktorze. esbuild (Vite) w klasie z samym dekoratorem klasy
     * wstawia zwykłe pola przed `super()`, co rzuca ReferenceError i element się nie tworzy.
     */
    declare private frame: number | undefined;

    @consume({context: applicationContext, subscribe: true})
    accessor controllers!: ApplicationContext;

    private onConfig = () => this.requestUpdate();

    connectedCallback() {
        super.connectedCallback();
        this.controllers.configController.watch("analogClock", DEFAULT_CONFIG).addListener(this.onConfig);
        // Po ponownym podłączeniu (zmiana strony) pętla rusza od nowa.
        if (this.hasUpdated) this.startLoop();
    }

    disconnectedCallback() {
        this.controllers.configController.watch("analogClock", DEFAULT_CONFIG).removeListener(this.onConfig);
        if (this.frame !== undefined) cancelAnimationFrame(this.frame);
        this.frame = undefined;
        super.disconnectedCallback();
    }

    firstUpdated() {
        this.startLoop();
    }

    private startLoop() {
        const hour = this.renderRoot.querySelector(".hourHand")!;
        const minute = this.renderRoot.querySelector(".minuteHand")!;
        const second = this.renderRoot.querySelector(".secondHand")!;
        const rotate = (element: Element, degrees: number) =>
            element.setAttribute("transform", `rotate(${degrees.toFixed(3)} ${C} ${C})`);

        const step = () => {
            const now = new Date();
            const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
            const minutes = now.getMinutes() + seconds / 60;
            const hours = (now.getHours() % 12) + minutes / 60;
            rotate(second, seconds * 6);
            rotate(minute, minutes * 6);
            rotate(hour, hours * 30);
            this.frame = requestAnimationFrame(step);
        };
        if (this.frame !== undefined) cancelAnimationFrame(this.frame);
        step();
    }

    render() {
        const ticks = Array.from({length: 60}, (_, i) => i % 5 === 0
            ? tick(i, R - 45, R, "hourTick")
            : tick(i, R - 20, R, "minuteTick"));
        const config: AnalogClockConfig = {...DEFAULT_CONFIG, ...this.controllers.configController.watch("analogClock", DEFAULT_CONFIG).value};
        const hours = config.numerals === "all" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
            : config.numerals === "quarters" ? [3, 6, 9, 12] : [];
        const numerals = hours.map(numeral);
        const style = `--dial: ${config.dialColor}; --ticks: ${config.tickColor}; --hour: ${config.hourHandColor};`
            + ` --minute: ${config.minuteHandColor}; --second: ${config.secondHandColor}`;
        return html`
            <svg viewBox="0 0 1080 1080" style=${style}>
                <circle class="dial" cx=${C} cy=${C} r=${C}/>
                ${ticks}
                ${numerals}
                <line class="hand hourHand" x1=${C} y1=${C + 40} x2=${C} y2=${C - 230}/>
                <line class="hand minuteHand" x1=${C} y1=${C + 50} x2=${C} y2=${C - 360}/>
                <line class="hand secondHand" x1=${C} y1=${C + 70} x2=${C} y2=${C - 395}/>
                <circle class="cap" cx=${C} cy=${C} r="14"/>
                <circle class="capDot" cx=${C} cy=${C} r="5"/>
            </svg>
        `;
    }
}
