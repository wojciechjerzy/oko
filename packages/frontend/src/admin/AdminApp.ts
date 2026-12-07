import {css, html, LitElement} from "lit";
import {customElement, state} from "lit/decorators.js";
import {views} from "./views";

declare global {
    interface HTMLElementTagNameMap {
        "admin-app": AdminApp;
    }
}

function currentViewId() {
    const id = location.hash.slice(1);
    return views.some(v => v.id === id) ? id : views[0].id;
}

/**
 * Szkielet panelu administratora: nagłówek, menu sekcji i treść wybranej sekcji.
 * Wybrana sekcja jest w adresie (`#id`), więc odświeżenie strony jej nie gubi.
 */
@customElement("admin-app")
export class AdminApp extends LitElement {

    static styles = css`
        :host {
            display: grid;
            grid-template-columns: 220px 1fr;
            grid-template-rows: auto 1fr;
            min-height: 100vh;
        }

        header {
            grid-column: 1 / -1;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 16px 24px;
            border-bottom: 1px solid var(--border);
        }

        .logo {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 3px solid var(--accent);
            box-sizing: border-box;
        }

        h1 {
            margin: 0;
            font-size: 18px;
            font-weight: 600;
        }

        h1 span {
            color: var(--muted);
            font-weight: 400;
        }

        nav {
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 16px 12px;
            border-right: 1px solid var(--border);
        }

        nav a {
            padding: 10px 12px;
            border-radius: 8px;
            color: var(--muted);
            text-decoration: none;
            font-size: 15px;
        }

        nav a:hover {
            color: var(--text);
            background: var(--panel);
        }

        nav a[aria-current="page"] {
            color: var(--text);
            background: var(--panel);
            box-shadow: inset 3px 0 0 var(--accent);
        }

        main {
            padding: 24px;
            max-width: 900px;
        }

        @media (max-width: 700px) {
            :host {
                grid-template-columns: 1fr;
                grid-template-rows: auto auto 1fr;
            }

            nav {
                flex-direction: row;
                overflow-x: auto;
                border-right: none;
                border-bottom: 1px solid var(--border);
            }

            nav a {
                white-space: nowrap;
            }

            main {
                padding: 16px;
            }
        }
    `;

    @state()
    accessor viewId = currentViewId();

    private onHashChange = () => this.viewId = currentViewId();

    connectedCallback() {
        super.connectedCallback();
        window.addEventListener("hashchange", this.onHashChange);
    }

    disconnectedCallback() {
        window.removeEventListener("hashchange", this.onHashChange);
        super.disconnectedCallback();
    }

    render() {
        const view = views.find(v => v.id === this.viewId) ?? views[0];
        return html`
            <header>
                <div class="logo"></div>
                <h1>OKO <span>· administrator</span></h1>
            </header>
            <nav>
                ${views.map(v => html`
                    <a href="#${v.id}" aria-current=${v.id === view.id ? "page" : "false"}>${v.label}</a>
                `)}
            </nav>
            <main>${view.render()}</main>
        `;
    }
}
