const rest = "http://localhost:2137/";

export type Info = {
    ok: true
    host: string,
    networks: { ssid: string | null, psk: string | null }[]
    availableNetworks: { ssid: string, signal: number }[]
}


export type Address = {
    host: string,
    ips: string[]
}

export class CommunicationController {
    readonly rest = rest;

    async saveConfig<T>(name: string, config: T): Promise<{ config: T, message: string }> {
        const response = await fetch(rest + `config/${name}`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(config),
        });
        const body = await response.json();
        if (!response.ok) {
            throw new Error(body.error);
        }
        return body;
    }

    async fetchAddress(): Promise<Address> {
        const response = await fetch(rest + "address")
        return await response.json();
    }

    async fetchInfo(): Promise<Info> {
        const response = await fetch(rest + "info")
        return await response.json();
    }

    async saveWifi(params: { ssid: string; psk: string }) {
        const response = await fetch(rest + "wifi", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(params),
        });
        return await response.json();
    }

    async setBrightness(number: number) {
        return await (await fetch(rest + `light?value=${number}`)).json();
    }
}