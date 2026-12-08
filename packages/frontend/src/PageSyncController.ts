import {CommunicationController} from "./CommunicationController";
import {Page} from "./Page";
import {State} from "./State";

/**
 * Synchronizuje stronę ekranu OKO z backendem bez WebSocketów (long polling):
 * - w pętli wysyła `GET /page/wait?since=<wersja>`; backend wstrzymuje odpowiedź do zmiany strony
 *   (albo ~25 s), więc zmiana z panelu administratora dochodzi od razu,
 * - zmianę z menu na ekranie zgłasza przez `PUT /page`, żeby panel widział aktualną stronę.
 */
export class PageSyncController {
    private readonly state: State;
    private readonly communication: CommunicationController;
    /** Ostatnia znana wersja z backendu; -1 przed pierwszą odpowiedzią. */
    private version = -1;
    /** true, gdy sami ustawiamy stronę z backendu; wtedy nie zgłaszamy jej z powrotem. */
    private applying = false;

    constructor({state, communicationController}: { state: State, communicationController: CommunicationController }) {
        this.state = state;
        this.communication = communicationController;
    }

    start() {
        this.state.page.addListener(page => {
            if (!this.applying) {
                void this.report(page);
            }
        });
        void this.listen();
    }

    private async listen() {
        for (; ;) {
            try {
                const snapshot = await this.communication.waitForPage(this.version);
                this.version = snapshot.version;
                if (snapshot.page === null) {
                    // Backend dopiero wystartował (albo przeładował kod) i nie zna strony: podajemy mu naszą.
                    void this.report(this.state.page.value);
                } else if (snapshot.page !== this.state.page.value) {
                    this.applying = true;
                    try {
                        this.state.page.value = snapshot.page;
                    } finally {
                        this.applying = false;
                    }
                }
            } catch (error) {
                console.warn("Page sync: backend not available, retrying", error);
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
        }
    }

    private async report(page: Page) {
        try {
            await this.communication.setPage(page);
        } catch (error) {
            console.warn("Page sync: page not reported", error);
        }
    }
}
