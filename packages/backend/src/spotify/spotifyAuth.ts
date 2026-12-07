import {readConfig, writeConfig} from "../config/configStore.js";
import {ConfigError} from "../config/ConfigError.js";

/**
 * Logowanie OKO do Spotify.
 *
 * Strona logowania (`packages/spotify`) jest hostowana pod https, bo tego wymaga Spotify.
 * Po zalogowaniu zapisuje token w swoim `backend.php` pod krótkim kodem i pokazuje ten kod.
 * Użytkownik wpisuje kod w panelu administratora, a ten backend odbiera token (jednorazowo),
 * przechowuje go w `config/spotify.json` i odświeża. Ekran OKO bierze token stąd.
 */
export const SPOTIFY_CLIENT_ID = "5e84c038c03c4d36ae8a807842a0f245";
export const SPOTIFY_LOGIN_PAGE = "https://teampretzels.com/spotify-redirect/";
/** Odświeżamy token, gdy zostało mniej niż tyle do jego wygaśnięcia. */
const REFRESH_MARGIN_MS = 10 * 60 * 1000;

type StoredToken = {
    access_token: string;
    refresh_token: string;
    token_type: string;
    scope: string;
    /** Chwila wygaśnięcia access_token (ms od 1970). */
    expires_at: number;
};

type SpotifyStore = {
    token?: StoredToken;
    displayName?: string;
};

type TokenResponse = {
    access_token: string;
    refresh_token?: string;
    token_type: string;
    scope: string;
    expires_in: number;
    error?: string;
    error_description?: string;
};

class SpotifyTokenError extends Error {
    constructor(readonly code: string, description?: string) {
        super(description ? `${code}: ${description}` : code);
    }
}

/** Plik `config/spotify.json`. Nie ma go w `features.ts`, więc `GET /config/spotify` nie zdradza tokenu. */
const STORE = "spotify";
const load = () => readConfig<SpotifyStore>(STORE, {});
const save = (store: SpotifyStore) => writeConfig(STORE, store);

async function refresh(refreshToken: string): Promise<StoredToken> {
    const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {"Content-Type": "application/x-www-form-urlencoded"},
        body: new URLSearchParams({
            client_id: SPOTIFY_CLIENT_ID,
            grant_type: "refresh_token",
            refresh_token: refreshToken
        })
    });
    const body = await response.json() as TokenResponse;
    if (!response.ok || body.error) {
        throw new SpotifyTokenError(body.error ?? String(response.status), body.error_description);
    }
    return {
        access_token: body.access_token,
        // Spotify nie zawsze zwraca nowy refresh_token; wtedy zostaje stary.
        refresh_token: body.refresh_token ?? refreshToken,
        token_type: body.token_type,
        scope: body.scope,
        expires_at: Date.now() + body.expires_in * 1000
    };
}

async function fetchDisplayName(accessToken: string): Promise<string | undefined> {
    try {
        const response = await fetch("https://api.spotify.com/v1/me", {
            headers: {Authorization: `Bearer ${accessToken}`}
        });
        const me = await response.json() as { display_name?: string, id?: string };
        return me.display_name ?? me.id;
    } catch {
        return undefined;
    }
}

/** Sprawdza refresh_token (odświeżając go), zapisuje logowanie i zwraca komunikat. */
async function saveLogin(refreshToken: string): Promise<string> {
    let token: StoredToken;
    try {
        token = await refresh(refreshToken);
    } catch (e) {
        throw new ConfigError(`Spotify odrzucił logowanie (${(e as Error).message}). Zaloguj się jeszcze raz.`);
    }
    const displayName = await fetchDisplayName(token.access_token);
    await save({token, displayName});
    return displayName ? `Zalogowano jako ${displayName}.` : "Zalogowano.";
}

export async function getStatus() {
    const store = await load();
    return {
        loggedIn: !!store.token,
        displayName: store.displayName,
        loginUrl: `${SPOTIFY_LOGIN_PAGE}?clientId=${SPOTIFY_CLIENT_ID}`
    };
}

/** Kod ze strony logowania: odbiera token z `backend.php` (jednorazowo) i zapisuje logowanie. */
export async function redeemCode(input: string): Promise<string> {
    // Kod jest pokazywany jako „ABCD-EFGH”; myślnik, spacje i wielkość liter nie mają znaczenia.
    const code = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length !== 8) {
        throw new ConfigError("Kod ma 8 znaków, np. ABCD-EFGH.");
    }
    let stored: { refresh_token?: string } | null;
    try {
        const response = await fetch(`${SPOTIFY_LOGIN_PAGE}backend.php?sessionId=${code}`);
        stored = await response.json();
    } catch (e) {
        throw new ConfigError(`Nie udało się połączyć ze stroną logowania (${(e as Error).message}).`);
    }
    if (!stored?.refresh_token) {
        throw new ConfigError("Nieprawidłowy albo już wykorzystany kod. Zaloguj się jeszcze raz.");
    }
    return saveLogin(stored.refresh_token);
}

/** Jednorazowe przeniesienie logowania z dawnego kiosku (refresh_token z jego localStorage). */
export async function importRefreshToken(refreshToken: string): Promise<string> {
    if ((await load()).token) {
        return "Backend ma już token Spotify.";
    }
    return saveLogin(refreshToken);
}

export async function logout() {
    await save({});
}

let refreshing: Promise<StoredToken | null> | undefined;

/**
 * Ważny access_token dla ekranu OKO; w razie potrzeby odświeżony.
 * Gdy Spotify odrzuci refresh_token (np. odebrano dostęp), wylogowuje i zwraca null.
 */
export async function getAccessToken(): Promise<StoredToken | null> {
    const store = await load();
    if (!store.token) return null;
    if (store.token.expires_at - Date.now() > REFRESH_MARGIN_MS) return store.token;

    // Jedno odświeżenie naraz: Spotify może unieważnić stary refresh_token po wydaniu nowego.
    refreshing ??= (async () => {
        const current = await load();
        if (!current.token) return null;
        try {
            const token = await refresh(current.token.refresh_token);
            await save({...current, token});
            return token;
        } catch (e) {
            if (e instanceof SpotifyTokenError && e.code === "invalid_grant") {
                await logout();
                return null;
            }
            throw e;
        }
    })().finally(() => refreshing = undefined);
    return refreshing;
}
