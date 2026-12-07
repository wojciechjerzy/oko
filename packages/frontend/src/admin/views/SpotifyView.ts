import {html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "spotify-view": SpotifyView;
    }
}

type SpotifyStatus = {
    loggedIn: boolean;
    displayName?: string;
    /** Strona logowania (`packages/spotify`, hostowana pod https). */
    loginUrl: string;
};

type Status = { kind: "ok" | "error" | "muted", text: string } | undefined;

/**
 * Logowanie OKO do Spotify: przycisk otwiera stronę logowania, która po zalogowaniu pokazuje kod.
 * Kod wpisany tutaj trafia do backendu (`POST /spotify/code`), który odbiera i przechowuje token.
 */
@customElement("spotify-view")
export class SpotifyView extends LitElement {

    static styles = viewStyles;

    @state()
    accessor spotify: SpotifyStatus | undefined;

    @state()
    accessor busy = false;

    @state()
    accessor status: Status;

    connectedCallback() {
        super.connectedCallback();
        void this.load();
    }

    async load() {
        try {
            this.spotify = await api.get<SpotifyStatus>("spotify/status");
        } catch (e) {
            this.status = {kind: "error", text: `Nie udało się wczytać stanu Spotify: ${(e as Error).message}`};
        }
    }

    async saveCode(event: SubmitEvent) {
        event.preventDefault();
        const formElement = event.target as HTMLFormElement;
        const code = String(new FormData(formElement).get("code") ?? "");

        this.busy = true;
        this.status = {kind: "muted", text: "Sprawdzam kod…"};
        try {
            const {message} = await api.post<{ message: string }>("spotify/code", {code});
            this.status = {kind: "ok", text: message};
            formElement.reset();
            await this.load();
        } catch (e) {
            this.status = {kind: "error", text: (e as Error).message};
        } finally {
            this.busy = false;
        }
    }

    async logout() {
        if (!confirm("Wylogować OKO ze Spotify?")) return;
        this.busy = true;
        try {
            const {message} = await api.post<{ message: string }>("spotify/logout", {});
            this.status = {kind: "ok", text: message};
            await this.load();
        } catch (e) {
            this.status = {kind: "error", text: (e as Error).message};
        } finally {
            this.busy = false;
        }
    }

    render() {
        const spotify = this.spotify;
        return html`
            <h2>Spotify</h2>
            <p class="lead">Konto Spotify, którego odtwarzacz OKO pokazuje i którym steruje.</p>
            <div class="card">
                ${spotify ? html`
                    <dl>
                        <dt>Konto</dt>
                        <dd class=${spotify.loggedIn ? "ok" : "muted"}>
                            ${spotify.loggedIn ? spotify.displayName ?? "zalogowano" : "nie zalogowano"}
                        </dd>
                    </dl>
                    <form @submit=${(e: SubmitEvent) => this.saveCode(e)}>
                        <label>
                            1. Zaloguj się do Spotify
                            <span class="hint">Otworzy się strona logowania. Po zalogowaniu pokaże kod.</span>
                        </label>
                        <div class="actions">
                            <a class="button primary" href=${spotify.loginUrl} target="_blank" rel="noopener">
                                ${spotify.loggedIn ? "Zaloguj na inne konto" : "Zaloguj się do Spotify"}
                            </a>
                            ${spotify.loggedIn ? html`
                                <button type="button" @click=${() => this.logout()} ?disabled=${this.busy}>Wyloguj</button>
                            ` : ""}
                        </div>
                        <label>
                            2. Wpisz kod ze strony logowania
                            <input name="code"
                                   required
                                   autocomplete="off"
                                   autocapitalize="characters"
                                   spellcheck="false"
                                   placeholder="ABCD-EFGH"/>
                        </label>
                        <div class="actions">
                            <button class="primary" type="submit" ?disabled=${this.busy}>Zapisz kod</button>
                        </div>
                    </form>
                ` : html`<p class="muted">Wczytuję…</p>`}
                ${this.status ? html`<p class=${this.status.kind}>${this.status.text}</p>` : ""}
            </div>
        `;
    }
}
