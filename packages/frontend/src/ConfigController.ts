import {CommunicationController} from "./CommunicationController";
import {ObservableValue} from "./ObservableValue";

/**
 * Ustawienia funkcji z panelu administratora, na żywo.
 * `watch(nazwa, domyślne)` zwraca ObservableValue, które aktualizuje się od razu po zapisie w panelu:
 * dla każdej nazwy działa jedna pętla wstrzymanych żądań `GET /config/<nazwa>/wait` (long polling).
 */
export class ConfigController {
    private readonly communication: CommunicationController;
    private readonly values = new Map<string, ObservableValue<unknown>>();

    constructor({communicationController}: { communicationController: CommunicationController }) {
        this.communication = communicationController;
    }

    watch<T>(name: string, defaults: T): ObservableValue<T> {
        let value = this.values.get(name) as ObservableValue<T> | undefined;
        if (!value) {
            value = new ObservableValue<T>(defaults);
            this.values.set(name, value as ObservableValue<unknown>);
            void this.listen(name, value);
        }
        return value;
    }

    private async listen<T>(name: string, value: ObservableValue<T>) {
        let version = -1;
        for (; ;) {
            try {
                const response = await this.communication.waitForConfig<T>(name, version);
                if (response.version !== version) {
                    version = response.version;
                    value.value = response.config;
                }
            } catch (error) {
                console.warn(`Config "${name}": not available, retrying`, error);
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
        }
    }
}
