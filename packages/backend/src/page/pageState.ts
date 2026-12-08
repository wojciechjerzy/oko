import {currentVersion, notify} from "../longPoll.js";
import type {PageId} from "./pages.js";

export const PAGE_TOPIC = "page";

export type PageSnapshot = {
    /** Aktualna strona ekranu OKO; null, dopóki ekran jej nie zgłosi ani panel jej nie ustawi. */
    page: PageId | null;
    /** Rośnie przy każdej zmianie strony; klient podaje ostatnią znaną wersję w `since`. */
    version: number;
};

/** W `globalThis`, żeby strona przetrwała przeładowanie modułów backendu przez runner. */
const state: { page: PageId | null } = ((globalThis as { __okoPageState?: { page: PageId | null } }).__okoPageState ??= {page: null});

export function getPage(): PageSnapshot {
    return {page: state.page, version: currentVersion(PAGE_TOPIC)};
}

/** Ustawia stronę i budzi wstrzymane żądania. Ta sama strona nie zmienia wersji. */
export function setPage(page: PageId): PageSnapshot {
    if (state.page !== page) {
        state.page = page;
        notify(PAGE_TOPIC);
    }
    return getPage();
}
