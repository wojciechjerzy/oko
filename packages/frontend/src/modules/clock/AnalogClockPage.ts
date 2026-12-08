import {css, html, LitElement, svg} from 'lit';
import {customElement} from 'lit/decorators.js';

declare global {
    interface HTMLElementTagNameMap {
        "analog-clock-page": AnalogClockPage;
    }
}

/** Środek płótna 1080×1080. */
const C = 540;
/** Zewnętrzny promień tarczy: mniej niż 440, więc pas menu przy krawędzi (440–540) jej nie zasłania. */
const R = 430;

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

        .minuteTick {
            stroke: rgba(255, 255, 255, 0.45);
            stroke-width: 3;
        }

        .hourTick {
            stroke: white;
            stroke-width: 8;
        }

        .hand {
            stroke: white;
        }

        .hourHand {
            stroke-width: 18;
        }

        .minuteHand {
            stroke-width: 11;
        }

        .secondHand {
            stroke: #ff5a36;
            stroke-width: 4;
        }

        .cap {
            fill: #ff5a36;
        }

        .capDot {
            fill: black;
        }
    `;

    /**
     * `declare`: bez inicjalizacji w konstruktorze. esbuild (Vite) w klasie z samym dekoratorem klasy
     * wstawia zwykłe pola przed `super()`, co rzuca ReferenceError i element się nie tworzy.
     */
    declare private frame: number | undefined;

    connectedCallback() {
        super.connectedCallback();
        // Po ponownym podłączeniu (zmiana strony) pętla rusza od nowa.
        if (this.hasUpdated) this.startLoop();
    }

    disconnectedCallback() {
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
        return html`
            <svg viewBox="0 0 1080 1080">
                ${ticks}
                <line class="hand hourHand" x1=${C} y1=${C + 40} x2=${C} y2=${C - 230}/>
                <line class="hand minuteHand" x1=${C} y1=${C + 50} x2=${C} y2=${C - 360}/>
                <line class="hand secondHand" x1=${C} y1=${C + 70} x2=${C} y2=${C - 395}/>
                <circle class="cap" cx=${C} cy=${C} r="14"/>
                <circle class="capDot" cx=${C} cy=${C} r="5"/>
            </svg>
        `;
    }
}
