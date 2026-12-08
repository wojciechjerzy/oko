import {css, html, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';

declare global {
    interface HTMLElementTagNameMap {
        "fireplace-page": FireplacePage;
    }
}

const VIDEO_ID = "sVQwfD5RxC4";

/**
 * Kominek: film z YouTube na całym płótnie 1080×1080.
 * Film 16:9 jest powiększony jak `object-fit: cover` (1920×1080, wyśrodkowany), żeby wypełnić okrąg bez czarnych pasów.
 * Autoodtwarzanie bez dźwięku (`mute=1`), bo Chromium blokuje autoodtwarzanie z dźwiękiem bez gestu użytkownika.
 */
@customElement("fireplace-page")
export class FireplacePage extends LitElement {

    static template({clazz}: { clazz: string }) {
        return html`
            <fireplace-page class=${clazz}></fireplace-page>
        `;
    }

    static styles = css`
        :host {
            display: block;
            overflow: hidden;
            background: black;
        }

        iframe {
            position: absolute;
            left: 50%;
            top: 50%;
            width: 1920px;
            height: 1080px;
            transform: translate(-50%, -50%);
            border: 0;
            pointer-events: none;
        }
    `;

    render() {
        const params = new URLSearchParams({
            autoplay: "1",
            mute: "1",
            loop: "1",
            playlist: VIDEO_ID,
            controls: "0",
            disablekb: "1",
            fs: "0",
            rel: "0",
            playsinline: "1",
            iv_load_policy: "3"
        });
        return html`
            <iframe
                    src="https://www.youtube.com/embed/${VIDEO_ID}?${params.toString()}"
                    allow="autoplay; encrypted-media"
                    referrerpolicy="strict-origin-when-cross-origin"
            ></iframe>`;
    }
}
