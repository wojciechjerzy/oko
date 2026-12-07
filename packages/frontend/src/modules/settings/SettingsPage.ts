import {css, html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import QRCode from "qrcode";
import {consume} from "@lit-labs/context";
import {type ApplicationContext, applicationContext} from "../../ApplicationContext";

declare global {
    interface HTMLElementTagNameMap {
        "settings-page": SettingsPage;
    }
}

/**
 * Strona ustawień pokazuje tylko kod QR do panelu administratora (`admin.html`).
 * Telefon w tej samej sieci skanuje go i otwiera panel.
 */
@customElement("settings-page")
export class SettingsPage extends LitElement {

    static template({clazz}: { clazz: string }) {
        return html`
            <settings-page class=${clazz}>

            </settings-page>
        `;
    }

    static styles = css`
        .content {
            width: 100%;
            height: 100%;
            left: 0px;
            top: 0px;
            position: absolute;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            gap: 24px;
            text-align: center;
        }

        img {
            width: 520px;
            height: 520px;
            border-radius: 24px;
            background: white;
        }

        .title {
            font-size: 40px;
        }

        .url {
            font-size: 24px;
            opacity: 0.7;
        }
    `;

    @consume({context: applicationContext, subscribe: true})
    accessor controllers!: ApplicationContext;

    /** Adres panelu administratora w sieci lokalnej, np. http://192.168.1.188:8080/admin.html */
    @state()
    accessor adminUrl: string | undefined;

    @state()
    accessor adminQr: string | undefined;

    connectedCallback() {
        super.connectedCallback();
        void this.loadAdminQr();
    }

    /**
     * Kiosk działa na `localhost`, więc adres IP w sieci bierzemy z backendu (`/address`).
     * Pobieramy go przy każdym wejściu na stronę, bo DHCP może go zmienić.
     */
    async loadAdminQr() {
        try {
            const {ips} = await this.controllers.communicationController.fetchAddress();
            if (ips.length === 0) {
                this.adminUrl = undefined;
                this.adminQr = undefined;
                return;
            }
            this.adminUrl = `http://${ips[0]}:${location.port || "8080"}/admin.html`;
            this.adminQr = await QRCode.toDataURL(this.adminUrl, {width: 1040, margin: 2});
        } catch (e) {
            console.error("Admin QR code not generated", e);
        }
    }

    render() {
        return html`
            <div class="content">
                <div class="title">Panel administratora</div>
                ${this.adminQr
                        ? html`<img src=${this.adminQr} alt="Kod QR do panelu administratora"/>
                               <div class="url">${this.adminUrl}</div>`
                        : html`<div class="url">Brak połączenia z siecią</div>`}
            </div>`
    }
}
