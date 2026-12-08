import type {AccessToken} from "@spotify/web-api-ts-sdk";
import type {Page} from "./Page";

const rest = "http://localhost:2137/";

export type Info = {
    ok: true
    host: string,
    networks: { ssid: string | null, psk: string | null }[]
    availableNetworks: { ssid: string, signal: number }[]
}


export type Address = {
    host: string,
    ips: string[]
}

export type PageSnapshot = {
    page: Page | null,
    version: number
}

export class CommunicationController {
    readonly rest = rest;

    /**
     * Czeka na zmianę strony (long polling): backend odpowiada, gdy wersja jest inna niż `since`,
     * a najpóźniej po ~25 s. Własny limit 35 s chroni przed zawieszonym połączeniem.
     */
    async waitForPage(since: number): Promise<PageSnapshot> {
        const response = await fetch(rest + `page/wait?since=${since}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(35000)
        });
        if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`);
        }
        return await response.json();
    }

    /**
     * Czeka na zmianę ustawień funkcji (long polling, `GET /config/<nazwa>/wait`).
     * Przy `since` = -1 odpowiada od razu bieżącymi ustawieniami.
     */
    async waitForConfig<T>(name: string, since: number): Promise<{ config: T, version: number }> {
        const response = await fetch(rest + `config/${name}/wait?since=${since}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(35000)
        });
        if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`);
        }
        return await response.json();
    }

    async setPage(page: Page): Promise<PageSnapshot> {
        const response = await fetch(rest + "page", {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({page}),
        });
        const body = await response.json();
        if (!response.ok) {
            throw new Error(body.error);
        }
        return body;
    }

    async fetchSpotifyToken(): Promise<{ clientId: string, token: AccessToken | null }> {
        const response = await fetch(rest + "spotify/token");
        const body = await response.json();
        if (!response.ok) {
            throw new Error(body.error);
        }
        return body;
    }

    /** Jednorazowe przeniesienie logowania Spotify z dawnego localStorage kiosku do backendu. */
    async importSpotifyRefreshToken(refresh_token: string): Promise<{ message: string }> {
        const response = await fetch(rest + "spotify/import", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({refresh_token}),
        });
        const body = await response.json();
        if (!response.ok) {
            throw new Error(body.error);
        }
        return body;
    }

    async saveConfig<T>(name: string, config: T): Promise<{ config: T, message: string }> {
        const response = await fetch(rest + `config/${name}`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(config),
        });
        const body = await response.json();
        if (!response.ok) {
            throw new Error(body.error);
        }
        return body;
    }

    async fetchAddress(): Promise<Address> {
        const response = await fetch(rest + "address")
        return await response.json();
    }

    async fetchInfo(): Promise<Info> {
        const response = await fetch(rest + "info")
        return await response.json();
    }

    async saveWifi(params: { ssid: string; psk: string }) {
        const response = await fetch(rest + "wifi", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(params),
        });
        return await response.json();
    }

    async setBrightness(number: number) {
        return await (await fetch(rest + `light?value=${number}`)).json();
    }
}