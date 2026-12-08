import {css, html, LitElement, TemplateResult} from 'lit';
import {customElement, property} from 'lit/decorators.js';

export type Button =
    {
        name: string | TemplateResult
        onClick: (menu: Button[]) => void
    }

@customElement("navigation-bar")
export class NavigationBar extends LitElement {

    static template({
                        clazz,
                        buttons,
                        numberOfButtons
                    }: {
        clazz: string;
        buttons: Button[],
        numberOfButtons: number
    }) {
        return html`
            <navigation-bar
                    class=${clazz}
                    .buttons=${buttons}
                    .numberOfButtons=${numberOfButtons}
            >
            </navigation-bar>`
    }

    /**
     * Przyciski to koła rozłożone równo na okręgu o promieniu 490 px (środek płótna 540,540),
     * czyli w pasie przy krawędzi okrągłego ekranu. Liczba miejsc to `numberOfButtons`.
     * Zawartość przycisku (emoji, tekst, obrazek) jest przycięta do koła.
     */
    static styles = css`
        :host {
            pointer-events: none;
        }

        .content {
            position: absolute;
            inset: 0;
        }

        .button {
            /* kąt między przyciskami i kąt tego przycisku (środek dawnego wycinka) */
            --alfa: calc(360deg / var(--steps));
            --angle: calc((var(--step) + 0.5) * var(--alfa));
            --radius: 490px;
            /* średnica: najwyżej 92 px (pas ma 100 px), mniej, gdy przycisków jest dużo */
            --size: min(92px, calc(2 * var(--radius) * sin(0.5 * var(--alfa)) - 8px));

            position: absolute;
            left: calc(50% + cos(var(--angle)) * var(--radius));
            top: calc(50% + sin(var(--angle)) * var(--radius));
            translate: -50% -50%;
            width: var(--size);
            height: var(--size);
            box-sizing: border-box;
            border: 2px solid white;
            border-radius: 50%;
            overflow: hidden;
            background-color: rgba(0, 0, 0, 0.6);
            color: white;
            font-size: calc(var(--size) * 0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            pointer-events: auto;
            user-select: none;
        }

        .button > * {
            max-width: 100%;
            max-height: 100%;
        }

        /* Ikony Lucide (utils/icon.ts): kreska w kolorze tekstu, 55% średnicy przycisku. */
        .button svg {
            width: 55%;
            height: 55%;
            stroke-width: 1.75;
        }
    `;

    @property({type: Array})
    accessor buttons: Button[] = [];

    @property({type: Number})
    accessor numberOfButtons: number = 24;

    render() {
        return html`
            <div class="content">
                ${this.buttons.map((button, index) => html`
                    <div class="button"
                         style="--step:${index}; --steps:${this.numberOfButtons}"
                         @mousedown=${(e: MouseEvent) => e.preventDefault()}
                         @click=${() => button.onClick(this.buttons)}>
                        ${button.name}
                    </div>
                `)}
            </div>
        `
    }
}
