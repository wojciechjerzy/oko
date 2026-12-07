import {css, html, LitElement, PropertyValues} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {consume} from "@lit-labs/context";
import {type ApplicationContext, applicationContext} from "../../ApplicationContext";
import {AlbumNotConfiguredError} from "./PhotoController";

declare global {
    interface HTMLElementTagNameMap {
        "photo-page": PhotoPage;
    }
}

@customElement("photo-page")
export class PhotoPage extends LitElement {
    private timeout: number = 0;

    static template({clazz}: { clazz: string }) {
        return html`
            <photo-page class=${clazz}>

            </photo-page>
        `;
    }

    static styles = css`
        .content {
            width: 100%;
            height: 100%;
            left: 0px;
            top: 0px;
            position: absolute;
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;

            .blend {
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.25);

                .photo {
                    width: 100%;
                    height: 100%;
                    background-size: contain;
                    background-position: center;
                    background-repeat: no-repeat;
                    border: solid black 5px;
                }
            }

            .message {
                position: absolute;
                left: 50%;
                top: 50%;
                transform: translate(-50%, -50%);
                width: 640px;
                padding: 32px;
                border-radius: 24px;
                background: rgba(0, 0, 0, 0.6);
                font-size: 36px;
                line-height: 1.4;
                text-align: center;
            }
        }
    `;

    @consume({context: applicationContext, subscribe: true})
    accessor controllers!: ApplicationContext;

    @state()
    accessor url: string | null = JSON.parse(localStorage.getItem("photo") ?? "null");

    /** Komunikat zamiast zdjęcia, np. gdy album nie jest ustawiony w panelu administratora. */
    @state()
    accessor message: string | undefined;

    connectedCallback() {
        super.connectedCallback();
        this.next();
    }

    disconnectedCallback() {
        clearTimeout(this.timeout);
        super.disconnectedCallback();
    }

    protected updated(_changedProperties: PropertyValues) {
        super.updated(_changedProperties);
        localStorage.setItem("photo", JSON.stringify(this.url));
    }

    async next() {
        clearTimeout(this.timeout);
        let delay = 60000;
        try {
            this.url = await this.controllers.photoController.getPhotoUrl();
            this.message = undefined;
        } catch (e) {
            // Bez albumu sprawdzamy częściej, żeby zdjęcia pojawiły się szybko po zapisie w panelu.
            delay = 10000;
            if (e instanceof AlbumNotConfiguredError) {
                this.url = null;
                this.message = "Ustaw album w panelu administratora. Kod QR jest w ustawieniach ⚙️";
            } else {
                console.error("Photo not loaded", e);
                this.message = this.url ? undefined : "Nie udało się pobrać zdjęcia";
            }
        }
        if (this.isConnected) {
            this.timeout = window.setTimeout(() => this.next(), delay);
        }
    }

    render() {
        return html`
            <div class="content" style="background-image: url('${this.url}')">
                <div class="blend" @click=${() => this.next()}>
                    <div class="photo" style="background-image: url('${this.url}')">
                    </div>
                </div>
                ${this.message ? html`<div class="message">${this.message}</div>` : ""}
            </div>
        `
    }
}
