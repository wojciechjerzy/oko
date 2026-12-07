import {SpotifyApi} from "@spotify/web-api-ts-sdk";

/**
 * Strona logowania OKO do Spotify (hostowana pod https, np. teampretzels.com/spotify-redirect/).
 *
 * 1. Panel administratora OKO otwiera ją z `?clientId=...`.
 * 2. Strona przekierowuje do Spotify (PKCE), Spotify wraca tu z `?code=...`.
 * 3. Strona wymienia kod na token, zapisuje go w `backend.php` pod krótkim kodem
 *    i pokazuje ten kod. Użytkownik wpisuje go w panelu, a backend OKO odbiera token (jednorazowo).
 */

const redirectUri = location.href.split("?")[0];
const params = new URLSearchParams(location.search);
const app = document.getElementById("app")!;
const scopes = [
    'user-read-private',
    'user-read-email',
    'user-read-playback-state',
    'user-read-currently-playing',
    'user-modify-playback-state'
];

/** Bez znaków łatwych do pomylenia (0/O, 1/I/L). */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(length = 8) {
    const values = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(values, x => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
}

function showError(text: string) {
    app.innerHTML = `
        <h1>Logowanie nieudane</h1>
        <p class="error"></p>
        <button>Spróbuj ponownie</button>`;
    app.querySelector(".error")!.textContent = text;
    app.querySelector("button")!.addEventListener("click", () => {
        const clientId = localStorage.getItem("clientId");
        location.href = clientId ? `${redirectUri}?clientId=${encodeURIComponent(clientId)}` : redirectUri;
    });
}

function showCode(code: string) {
    app.innerHTML = `
        <h1>Zalogowano do Spotify</h1>
        <p>Wpisz ten kod w panelu administratora OKO, w zakładce „Spotify”:</p>
        <div class="code"></div>
        <p>Kod działa jeden raz. Po wpisaniu możesz zamknąć tę stronę.</p>`;
    app.querySelector(".code")!.textContent = `${code.slice(0, 4)}-${code.slice(4)}`;
}

async function finishLogin(clientId: string) {
    const api = SpotifyApi.withUserAuthorization(clientId, redirectUri, scopes);
    const response = await api.authenticate();
    if (!response.authenticated) {
        throw new Error("Spotify nie potwierdził logowania.");
    }
    const code = generateCode();
    const result = await fetch(`backend.php?sessionId=${code}`, {
        body: JSON.stringify(response.accessToken),
        method: "POST",
        headers: {"Content-Type": "application/json"}
    });
    if (!result.ok) {
        throw new Error(`Nie udało się zapisać tokenu (${result.status}).`);
    }
    // Token jest już w backend.php; w tej przeglądarce nie zostawiamy go.
    localStorage.clear();
    showCode(code);
}

if (params.get("error")) {
    showError(`Spotify przerwał logowanie (${params.get("error")}).`);
} else if (params.get("code")) {
    const clientId = localStorage.getItem("clientId");
    if (!clientId) {
        showError("Brak identyfikatora aplikacji. Otwórz tę stronę ponownie z panelu administratora OKO.");
    } else {
        finishLogin(clientId).catch(e => showError(String(e?.message ?? e)));
    }
} else if (params.get("clientId")) {
    const clientId = params.get("clientId")!;
    // Czyścimy dawny token SDK, żeby zawsze zalogować się od nowa (np. na inne konto).
    localStorage.clear();
    localStorage.setItem("clientId", clientId);
    SpotifyApi.withUserAuthorization(clientId, redirectUri, scopes).authenticate()
        .catch(e => showError(String(e?.message ?? e)));
} else {
    showError("Otwórz tę stronę przyciskiem „Zaloguj się do Spotify” w panelu administratora OKO.");
}
