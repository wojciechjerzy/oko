import {Request, Response} from "express";
import os from "os";

export type Address = {
    host: string;
    /** Adresy IPv4 w sieci lokalnej (bez 127.0.0.1), najpierw wlan i eth. */
    ips: string[];
};

function interfaceRank(name: string) {
    if (name.startsWith("wlan")) return 0;
    if (name.startsWith("eth") || name.startsWith("en")) return 1;
    return 2;
}

/**
 * Adresy, pod którymi OKO jest widoczne w sieci lokalnej.
 * Frontend działa na `localhost`, więc sam ich nie zna, a potrzebuje ich np. do kodu QR panelu administratora.
 */
export function addressEndpoint() {
    return (_req: Request, res: Response) => {
        const ips = Object.entries(os.networkInterfaces())
            .sort(([a], [b]) => interfaceRank(a) - interfaceRank(b))
            .flatMap(([, addresses]) => addresses ?? [])
            .filter(a => a.family === "IPv4" && !a.internal)
            .map(a => a.address);
        const address: Address = {host: os.hostname(), ips};
        res.json(address);
    };
}
