import {Page} from "./Page";

export type Data = {
    brightness?: number;
    page: Page;
    /** Dawny adres albumu. Teraz jest w ustawieniach backendu; main.ts przenosi go tam raz i usuwa. */
    photosUrl?: string;
}