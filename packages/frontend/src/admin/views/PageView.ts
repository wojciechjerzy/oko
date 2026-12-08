import {css, html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {api, BACKEND_URL} from "../api";
import {viewStyles} from "../styles";

declare global {
    interface HTMLElementTagNameMap {
        "page-view": PageView;
    }
}

type PageInfo = { id: string, label: string, icon: string };
type PageSnapshot = { page: string | null, version: number };

/**
 * Zmiana strony na ekranie OKO. Wybór idzie do backendu (`PUT /page`), a ekran OKO
 * czeka na niego wstrzymanym żądaniem (`GET /page/wait`). Ta sekcja też tak nasłuchuje,
 * więc zmiana zrobiona z menu na ekranie od razu pojawia się tutaj.
 */
@customElement("page-view")
export class PageView extends LitElement {

    static styles = [viewStyles, css`
        .pages {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
            gap: 12px;
        }

        .pages button {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            padding: 16px 8px;
        }

        .pages .icon {
            font-size: 32px;
            line-height: 1;
        }

        .pages button[aria-pressed="true"] {
            border-color: var(--accent);
            box-shadow: inset 0 0 0 1px var(--accent);
        }
    `];

    @state()
    accessor pages: PageInfo[] = [];

    @state()
    accessor current: PageSnapshot | undefined;

    @state()
    accessor error: string | undefined;

    private abort: AbortController | undefined;

    connectedCallback() {
        super.connectedCallback();
        this.abort = new AbortController();
        void this.listen(this.abort.signal);
    }

    disconnectedCallback() {
        this.abort?.abort();
        super.disconnectedCallback();
    }

    private async listen(signal: AbortSignal) {
        try {
            const {pages, ...snapshot} = await api.get<PageSnapshot & { pages: PageInfo[] }>("page");
            this.pages = pages;
            this.current = snapshot;
        } catch (e) {
            this.error = `Nie udało się wczytać stron: ${(e as Error).message}`;
        }
        while (!signal.aborted) {
            try {
                this.current = await this.waitForChange(this.current?.version ?? -1, signal);
                this.error = undefined;
            } catch (e) {
                if (signal.aborted) return;
                this.error = `Brak połączenia z OKO, ponawiam… (${(e as Error).message})`;
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
        }
    }

    /** Wstrzymane żądanie: wraca, gdy strona się zmieni (albo po ~25 s bez zmiany). */
    private async waitForChange(since: number, signal: AbortSignal): Promise<PageSnapshot> {
        const timeout = new AbortController();
        const timer = setTimeout(() => timeout.abort(), 35000);
        const onAbort = () => timeout.abort();
        signal.addEventListener("abort", onAbort);
        try {
            const response = await fetch(`${BACKEND_URL}page/wait?since=${since}`, {
                cache: "no-store",
                signal: timeout.signal
            });
            if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
            return await response.json() as PageSnapshot;
        } finally {
            clearTimeout(timer);
            signal.removeEventListener("abort", onAbort);
        }
    }

    private async select(page: string) {
        try {
            this.current = await api.put<PageSnapshot>("page", {page});
        } catch (e) {
            this.error = (e as Error).message;
        }
    }

    render() {
        return html`
            <h2>Strona ekranu</h2>
            <p class="lead">Co pokazuje OKO. Wybrana strona pojawia się na ekranie od razu.</p>
            <div class="card">
                <div class="pages">
                    ${this.pages.map(p => html`
                        <button aria-pressed=${this.current?.page === p.id ? "true" : "false"}
                                @click=${() => this.select(p.id)}>
                            <span class="icon">${p.icon}</span>
                            <span>${p.label}</span>
                        </button>
                    `)}
                </div>
                ${this.error ? html`<p class="error">${this.error}</p>` : ""}
            </div>
        `;
    }
}
