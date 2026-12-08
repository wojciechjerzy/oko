import {html, type TemplateResult} from "lit";
import {createElement, type IconNode} from "lucide";

/**
 * Ikona z zestawu Lucide (https://lucide.dev, licencja ISC) jako element do szablonu Lit.
 * Kolor bierze z `color` rodzica (`stroke="currentColor"`), a rozmiar ustawia CSS rodzica (`svg {...}`).
 *
 * Użycie: `import {Clock} from "lucide"; icon(Clock)`.
 */
export function icon(node: IconNode): TemplateResult {
    return html`${createElement(node, {"aria-hidden": "true"})}`;
}
