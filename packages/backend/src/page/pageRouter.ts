import express, {Request, Response} from "express";
import {isPageId, PAGES} from "./pages.js";
import {getPage, PAGE_TOPIC, setPage} from "./pageState.js";
import {longPoll} from "../longPoll.js";

/**
 * /page — która strona jest na ekranie OKO.
 * - GET  /page            → {page, version, pages}; `pages` to lista stron dla panelu
 * - PUT  /page {page}     → {page, version}; zmiana z panelu albo zgłoszenie z ekranu OKO
 * - GET  /page/wait?since=<version> → {page, version}; wstrzymane, aż wersja będzie inna niż `since`
 *   (albo do 25 s). Ekran OKO i panel pytają w pętli, więc zmiana dochodzi od razu, bez WebSocketów.
 */
export function pageRouter() {
    const router = express.Router();

    router.get("/", (_req: Request, res: Response) => {
        res.json({...getPage(), pages: PAGES});
    });

    router.put("/", (req: Request, res: Response) => {
        const page = req.body?.page;
        if (!isPageId(page)) {
            res.status(400).json({error: `Nieznana strona: ${page}`});
            return;
        }
        res.json(setPage(page));
    });

    router.get("/wait", (req: Request, res: Response) => longPoll(req, res, PAGE_TOPIC, () => ({page: getPage().page})));

    return router;
}
