import {html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api, BACKEND_URL, type Info} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "status-view": StatusView;
    }
}

/**
 * Pierwsza sekcja panelu i wzór dla kolejnych: pobiera dane z backendu
 * i pokazuje stan ładowania, błąd albo wynik.
 */
@customElement("status-view")
export class StatusView extends LitElement {

    static styles = viewStyles;

    @state()
    accessor info: Info | undefined;

    @state()
    accessor error: string | undefined;

    @state()
    accessor loading = false;

    connectedCallback() {
        super.connectedCallback();
        void this.load();
    }

    async load() {
        this.loading = true;
        this.error = undefined;
        try {
            this.info = await api.info();
        } catch (e) {
            this.error = String(e);
        } finally {
            this.loading = false;
        }
    }

    render() {
        return html`
            <h2>Stan urządzenia</h2>
            <p class="lead">Połączenie panelu z backendem OKO.</p>
            <div class="card">
                <dl>
                    <dt>Backend</dt>
                    <dd>${BACKEND_URL}</dd>
                    <dt>Połączenie</dt>
                    <dd>
                        ${this.loading ? "sprawdzam…"
                                : this.error ? html`<span class="error">brak (${this.error})</span>`
                                        : html`<span class="ok">działa</span>`}
                    </dd>
                    ${this.info ? html`
                        <dt>Host</dt>
                        <dd>${this.info.host}</dd>
                        <dt>Zapisane sieci Wi-Fi</dt>
                        <dd>${this.info.networks.map(n => n.ssid ?? "—").join(", ") || "—"}</dd>
                    ` : ""}
                </dl>
                <div class="actions">
                    <button @click=${() => this.load()} ?disabled=${this.loading}>Odśwież</button>
                </div>
            </div>
        `;
    }
}
