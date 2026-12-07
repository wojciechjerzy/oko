import express, {Request, Response} from "express";
import {ConfigError} from "../config/ConfigError.js";
import {getAccessToken, getStatus, importRefreshToken, logout, redeemCode, SPOTIFY_CLIENT_ID} from "./spotifyAuth.js";

function handle(action: (req: Request) => Promise<unknown>) {
    return async (req: Request, res: Response) => {
        try {
            res.json(await action(req));
        } catch (e) {
            if (e instanceof ConfigError) {
                res.status(400).json({error: e.message});
            } else {
                res.status(500).json({error: `Błąd Spotify: ${(e as Error).message ?? e}`});
            }
        }
    };
}

/**
 * /spotify/... — logowanie (panel administratora) i token (ekran OKO).
 * - GET  status → {loggedIn, displayName, loginUrl}
 * - POST code   {code} → {message}; kod ze strony logowania
 * - POST logout → {message}
 * - POST import {refresh_token} → {message}; jednorazowe przeniesienie z dawnego kiosku
 * - GET  token  → {clientId, token} w formacie AccessToken z SDK, albo {token: null}
 */
export function spotifyRouter() {
    const router = express.Router();

    router.get("/status", handle(() => getStatus()));
    router.post("/code", handle(async (req) => ({message: await redeemCode(String(req.body?.code ?? ""))})));
    router.post("/logout", handle(async () => {
        await logout();
        return {message: "Wylogowano ze Spotify."};
    }));
    router.post("/import", handle(async (req) => ({message: await importRefreshToken(String(req.body?.refresh_token ?? ""))})));
    router.get("/token", handle(async () => {
        const token = await getAccessToken();
        return {
            clientId: SPOTIFY_CLIENT_ID,
            token: token && {
                access_token: token.access_token,
                token_type: token.token_type,
                expires_in: Math.floor((token.expires_at - Date.now()) / 1000),
                expires: token.expires_at,
                // Ekran OKO nie odświeża tokenu sam; robi to backend.
                refresh_token: ""
            }
        };
    }));

    return router;
}
