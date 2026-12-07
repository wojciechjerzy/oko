import {Request, Response} from 'express';
import {fetchImageUrls} from "./fetchImageUrls.js";
import {readConfig} from "./config/configStore.js";
import {photosConfig} from "./config/photosConfig.js";

/**
 * GET /photo — losowe zdjęcie z albumu Google Photos.
 * Adres albumu pochodzi z ustawień (`config/photos.json`, panel administratora).
 * Parametr `?url=` nadal działa i ma pierwszeństwo.
 */
export function photosGetEndpoint() {
    return async (req: Request, res: Response) => {
        try {
            const url = (req.query.url as string | undefined)
                || (await readConfig("photos", photosConfig.defaults)).albumUrl;
            if (!url) {
                res.status(400).json({error: 'Album URL not configured'});
                return;
            }
            const images = await fetchImageUrls(url);
            if (!images.length) {
                res.status(404).json({error: 'No images found'});
                return;
            }
            const image = images[Math.floor(Math.random() * images.length)];
            const randomPhotoResponse = await fetch(image, {
                headers: {'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)'},
            });
            res.setHeader('Content-Type', randomPhotoResponse.headers.get('content-type') || 'image/jpeg');
            res.send(Buffer.from(await randomPhotoResponse.arrayBuffer()));
        } catch (e) {
            res.status(502).json({error: `Photo not loaded: ${e}`});
        }
    };
}
