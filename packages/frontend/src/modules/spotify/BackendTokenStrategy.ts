import type {AccessToken, IAuthStrategy} from "@spotify/web-api-ts-sdk";
import {CommunicationController} from "../../CommunicationController";

/** Brak logowania do Spotify w backendzie (trzeba zalogować się w panelu administratora). */
export class SpotifyNotLoggedInError extends Error {
}

/**
 * Strategia logowania SDK Spotify, która nie loguje się sama, tylko bierze token z backendu OKO
 * (`GET /spotify/token`). Backend trzyma refresh_token i odświeża token przed wygaśnięciem.
 */
export class BackendTokenStrategy implements IAuthStrategy {
    private token: AccessToken | null = null;

    constructor(private readonly communication: CommunicationController) {
    }

    setConfiguration() {
    }

    async getOrCreateAccessToken(): Promise<AccessToken> {
        // Bierzemy nowy token minutę przed wygaśnięciem; backend odświeża go wcześniej.
        if (!this.token || (this.token.expires ?? 0) - Date.now() < 60_000) {
            const {token} = await this.communication.fetchSpotifyToken();
            if (!token) {
                this.token = null;
                throw new SpotifyNotLoggedInError();
            }
            this.token = token;
        }
        return this.token;
    }

    async getAccessToken(): Promise<AccessToken | null> {
        return this.token;
    }

    removeAccessToken() {
        this.token = null;
    }
}
