/**
 * Komunikacja panelu administratora z backendem OKO (Express, port 2137).
 *
 * Panel otwieramy z innego urządzenia (telefon, laptop), więc nie możemy użyć
 * `localhost`. Backend szukamy pod tym samym hostem, z którego przyszła strona.
 */
export const BACKEND_URL = `${location.protocol}//${location.hostname}:2137/`;

export type Info = {
    ok: true;
    host: string;
    networks: { ssid: string | null, psk: string | null }[];
    availableNetworks: { ssid: string, signal?: number }[];
};

/** Odpowiedź na zapis ustawień: zapisane ustawienia i komunikat dla użytkownika. */
export type SaveResult<T> = {
    config: T;
    message: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(BACKEND_URL + path, init);
    if (!response.ok) {
        // Backend zwraca błędy jako {error: "..."}; ten tekst pokazujemy w formularzu.
        const body = await response.json().catch(() => undefined) as { error?: string } | undefined;
        throw new Error(body?.error ?? `${response.status} ${response.statusText}`);
    }
    return await response.json() as T;
}

export const api = {
    info: () => request<Info>("info"),
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body: unknown) => request<T>(path, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(body)
    }),
    put: <T>(path: string, body: unknown) => request<T>(path, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(body)
    }),
    /** Ustawienia jednej funkcji OKO (`GET /config/<nazwa>`). */
    getConfig: <T>(name: string) => request<T>(`config/${name}`),
    /** Zapis ustawień jednej funkcji (`PUT /config/<nazwa>`). Backend je sprawdza; przy błędzie rzuca wyjątek z opisem. */
    saveConfig: <T>(name: string, config: T) => request<SaveResult<T>>(`config/${name}`, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(config)
    })
};
