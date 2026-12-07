import {fetchImageUrls} from "../fetchImageUrls.js";
import {ConfigError} from "./ConfigError.js";
import type {ConfigFeature} from "./features.js";

export type PhotosConfig = {
    /** Link do udostępnionego albumu Google Photos, np. https://photos.app.goo.gl/... Pusty: brak albumu. */
    albumUrl: string;
};

export const photosConfig: ConfigFeature<PhotosConfig> = {
    defaults: {albumUrl: ""},

    async validate(body) {
        const albumUrl = typeof body.albumUrl === "string" ? body.albumUrl.trim() : "";
        if (!albumUrl) {
            return {config: {albumUrl: ""}, message: "Usunięto album."};
        }

        let url: URL;
        try {
            url = new URL(albumUrl);
        } catch {
            throw new ConfigError("To nie jest poprawny adres URL.");
        }
        if (url.protocol !== "https:") {
            throw new ConfigError("Adres albumu musi zaczynać się od https://");
        }

        let photoCount: number;
        try {
            photoCount = (await fetchImageUrls(albumUrl)).length;
        } catch {
            throw new ConfigError("Nie udało się otworzyć albumu. Sprawdź adres i połączenie z internetem.");
        }
        if (photoCount === 0) {
            throw new ConfigError("W albumie nie znaleziono zdjęć. Sprawdź, czy album jest udostępniony przez link.");
        }
        return {config: {albumUrl}, message: `Zapisano. Znalezione zdjęcia: ${photoCount}.`};
    }
};
