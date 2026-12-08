import {Request, Response} from "express";

/**
 * Long polling bez WebSocketów: klient pyta `...?since=<wersja>`, a backend wstrzymuje odpowiedź,
 * dopóki temat (np. „page”, „config:brightness”) nie dostanie nowej wersji, najdłużej `WAIT_TIMEOUT_MS`.
 *
 * Stan jest w `globalThis`, bo runner przeładowuje moduły backendu po każdej zmianie kodu.
 * Bez tego wstrzymane żądania zostałyby przy starym module i nie dostałyby zmiany.
 */
export const WAIT_TIMEOUT_MS = 25_000;

type Topic = {
    version: number;
    waiters: Set<() => void>;
};

const topics: Map<string, Topic> = ((globalThis as { __okoTopics?: Map<string, Topic> }).__okoTopics ??= new Map());

function topic(name: string): Topic {
    let t = topics.get(name);
    if (!t) {
        t = {version: 0, waiters: new Set()};
        topics.set(name, t);
    }
    return t;
}

export function currentVersion(name: string): number {
    return topic(name).version;
}

/** Nowa wersja tematu: budzi wszystkie wstrzymane żądania. */
export function notify(name: string): number {
    const t = topic(name);
    t.version++;
    const waiters = [...t.waiters];
    t.waiters.clear();
    waiters.forEach(wake => wake());
    return t.version;
}

/** Czeka, aż wersja tematu będzie inna niż `since` (od razu, jeśli już jest), albo do limitu czasu. */
function waitForVersion(name: string, since: number, timeoutMs: number, signal: AbortSignal): Promise<void> {
    const t = topic(name);
    if (t.version !== since) return Promise.resolve();
    return new Promise(resolve => {
        const done = () => {
            clearTimeout(timer);
            t.waiters.delete(done);
            signal.removeEventListener("abort", done);
            resolve();
        };
        const timer = setTimeout(done, timeoutMs);
        t.waiters.add(done);
        signal.addEventListener("abort", done);
    });
}

/**
 * Obsługa wstrzymanego żądania: czeka na zmianę tematu i odpowiada `{...snapshot(), version}`.
 * Po limicie czasu odpowiada bieżącym stanem (ta sama wersja), a klient po prostu pyta ponownie.
 */
export async function longPoll(req: Request, res: Response, name: string, snapshot: () => object | Promise<object>) {
    const since = Number(req.query.since);
    const controller = new AbortController();
    // „close” przychodzi też po zwykłym wysłaniu odpowiedzi; wtedy abort nic już nie zmienia.
    res.on("close", () => controller.abort());
    await waitForVersion(name, Number.isFinite(since) ? since : -1, WAIT_TIMEOUT_MS, controller.signal);
    if (controller.signal.aborted || res.writableEnded) return;
    try {
        const body = {...await snapshot(), version: currentVersion(name)};
        res.set("Cache-Control", "no-store").json(body);
    } catch (e) {
        res.status(500).json({error: String(e)});
    }
}
