import {html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "photos-view": PhotosView;
    }
}

/** Ustawienia funkcji „Zdjęcia”, zgodne z `backend/src/config/photosConfig.ts`. */
type PhotosConfig = {
    albumUrl: string;
};

type Status = { kind: "ok" | "error" | "muted", text: string } | undefined;

/**
 * Formularz albumu Google Photos. Zapis trafia do backendu (`PUT /config/photos`),
 * który sprawdza, czy w albumie są zdjęcia. Ekran OKO pokaże nowe zdjęcia przy następnej zmianie.
 */
@customElement("photos-view")
export class PhotosView extends LitElement {

    static styles = viewStyles;

    @state()
    accessor config: PhotosConfig | undefined;

    @state()
    accessor saving = false;

    @state()
    accessor status: Status;

    connectedCallback() {
        super.connectedCallback();
        void this.load();
    }

    async load() {
        try {
            this.config = await api.getConfig<PhotosConfig>("photos");
        } catch (e) {
            this.status = {kind: "error", text: `Nie udało się wczytać ustawień: ${(e as Error).message}`};
        }
    }

    async save(event: SubmitEvent) {
        event.preventDefault();
        const form = new FormData(event.target as HTMLFormElement);
        const config: PhotosConfig = {albumUrl: String(form.get("albumUrl") ?? "")};

        this.saving = true;
        this.status = {kind: "muted", text: "Sprawdzam album…"};
        try {
            const result = await api.saveConfig("photos", config);
            this.config = result.config;
            this.status = {kind: "ok", text: result.message};
        } catch (e) {
            this.status = {kind: "error", text: (e as Error).message};
        } finally {
            this.saving = false;
        }
    }

    render() {
        return html`
            <h2>Album Google</h2>
            <p class="lead">Zdjęcia z tego albumu OKO pokazuje na stronie „Zdjęcia”, zmieniając je co minutę.</p>
            <div class="card">
                ${this.config ? html`
                    <form @submit=${(e: SubmitEvent) => this.save(e)}>
                        <label>
                            Link do albumu
                            <input name="albumUrl"
                                   type="url"
                                   inputmode="url"
                                   autocomplete="off"
                                   placeholder="https://photos.app.goo.gl/…"
                                   .value=${this.config.albumUrl}/>
                            <span class="hint">
                                W Zdjęciach Google otwórz album, wybierz „Udostępnij” → „Utwórz link” i wklej go tutaj.
                                Puste pole usuwa album.
                            </span>
                        </label>
                        <div class="actions">
                            <button class="primary" type="submit" ?disabled=${this.saving}>Zapisz</button>
                            ${this.status ? html`<span class=${this.status.kind}>${this.status.text}</span>` : ""}
                        </div>
                    </form>
                ` : html`<span class=${this.status?.kind ?? "muted"}>${this.status?.text ?? "Wczytuję…"}</span>`}
            </div>
        `;
    }
}
