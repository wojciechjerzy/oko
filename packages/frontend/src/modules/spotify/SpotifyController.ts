import {Devices, PlaybackState, SpotifyApi} from "@spotify/web-api-ts-sdk";
import EventEmitter from "eventemitter3";
import {ifDefined} from "../../utils/ifDefined";
import {isDeviceSupportsVolume} from "./utils/IsDeviceSupportsVolume";
import {CommunicationController} from "../../CommunicationController";
import {BackendTokenStrategy, SpotifyNotLoggedInError} from "./BackendTokenStrategy";

/**
 * Odtwarzacz Spotify na ekranie OKO. Logowanie jest w panelu administratora,
 * a token trzyma i odświeża backend (`BackendTokenStrategy`).
 */
export class SpotifyController extends EventEmitter {

    readonly api: SpotifyApi;
    /** undefined: jeszcze nie wiadomo; false: backend nie ma logowania do Spotify. */
    loggedIn: boolean | undefined = undefined;
    playbackState: PlaybackState | null = null;
    devices: Devices | null = null;

    private readonly communication: CommunicationController;
    private readonly strategy: BackendTokenStrategy;

    constructor({communicationController}: { communicationController: CommunicationController }) {
        super();
        this.communication = communicationController;
        this.strategy = new BackendTokenStrategy(communicationController);
        this.api = new SpotifyApi(this.strategy);
        this.init();
    }

    async init() {
        await this.migrateOldToken();
        setInterval(() => this.update(), 5000);
        this.update();
    }

    /**
     * Dawniej kiosk trzymał token w localStorage („refresh_token”). Przenosimy go raz do backendu,
     * żeby nie trzeba było logować się od nowa.
     */
    private async migrateOldToken() {
        const old = JSON.parse(localStorage.getItem("refresh_token") ?? "null") as { refresh_token?: string } | null;
        if (!old?.refresh_token) {
            localStorage.removeItem("refresh_token");
            return;
        }
        try {
            console.log((await this.communication.importSpotifyRefreshToken(old.refresh_token)).message);
            localStorage.removeItem("refresh_token");
        } catch (error) {
            console.warn("Old Spotify token not migrated", error);
            // Brak połączenia z backendem (TypeError z fetch): spróbujemy przy następnym starcie.
            // Każdy inny błąd to nieważny token: trzeba zalogować się w panelu, starego nie trzymamy.
            if (!(error instanceof TypeError)) {
                localStorage.removeItem("refresh_token");
            }
        }
    }

    async update() {
        try {
            this.playbackState = await this.api.player.getPlaybackState("PL") ?? null;
            this.loggedIn = true;
            this.emit("update");
            this.devices = await this.api.player.getAvailableDevices() ?? null;
            this.emit("update");
        } catch (error) {
            if (error instanceof SpotifyNotLoggedInError) {
                if (this.loggedIn !== false) {
                    this.loggedIn = false;
                    this.playbackState = null;
                    this.devices = null;
                    this.emit("update");
                }
            } else {
                console.error("Spotify update error", error);
                // Np. 401 po odebraniu dostępu: przy następnej próbie weźmiemy świeży token z backendu.
                this.strategy.removeAccessToken();
            }
        }
    }

    async previous() {
        ifDefined(await this.getActiveDeviceId(), async deviceId => {
            await this.api.player.skipToPrevious(deviceId);
            this.update()
        })
    }

    async next() {
        ifDefined(await this.getActiveDeviceId(), async deviceId => {
            await this.api.player.skipToNext(deviceId);
            this.update()
        })
    }

    async volume(volume_percent: number) {
        ifDefined(await this.getActiveDevice(), device => {
            if (device.id && isDeviceSupportsVolume(device)) {
                this.api.player.setPlaybackVolume(volume_percent, device.id)
            }
        })
    }

    async pause() {
        ifDefined(await this.getPlaybackState(), async playbackState => {
            await ifDefined(playbackState.device.id, deviceId => playbackState.is_playing
                ? this.api.player.pausePlayback(deviceId)
                : this.api.player.startResumePlayback(deviceId))
            this.update();
        })
    }

    private async getPlaybackState() {
        return ifDefined(this.api, async api => {
            this.playbackState = await api.player.getPlaybackState();
            this.emit("update");
            return this.playbackState;
        })
    }

    private async getActiveDevice() {
        const playbackState = await this.getPlaybackState();
        return playbackState?.device;
    }

    private async getActiveDeviceId() {
        const activeDevice = await this.getActiveDevice();
        return activeDevice?.id;
    }

    async changeDevice(deviceId: string) {
        await this.api.player.transferPlayback([deviceId]);
        this.update()
    }
}
