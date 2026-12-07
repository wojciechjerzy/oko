import {CommunicationController} from "../../CommunicationController";

/** Brak albumu w ustawieniach (backend: 400 „Album URL not configured”). */
export class AlbumNotConfiguredError extends Error {
}

export class PhotoController {
    private communication: CommunicationController;

    constructor({communicationController}: { communicationController: CommunicationController }) {
        this.communication = communicationController;
    }

    /**
     * Losowe zdjęcie z albumu jako data URL. Adres albumu zna backend
     * (ustawienia `photos` z panelu administratora).
     */
    async getPhotoUrl(): Promise<string> {
        const response = await fetch(`${this.communication.rest}photo?${Math.random()}`);
        if (response.status === 400) {
            throw new AlbumNotConfiguredError();
        }
        if (!response.ok) {
            const body = await response.json().catch(() => undefined) as { error?: string } | undefined;
            throw new Error(body?.error ?? `${response.status} ${response.statusText}`);
        }
        const blob = await response.blob();
        return await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    }
}
