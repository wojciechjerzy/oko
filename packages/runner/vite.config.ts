import {defineConfig, type Plugin, type ViteDevServer} from "vite";
import * as http from "http";
import * as path from "path";
import {fileURLToPath} from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, "../frontend");
const BACKEND_SRC = path.resolve(__dirname, "../backend/src");

type RequestHandler = (req: http.IncomingMessage, res: http.ServerResponse) => void;

/**
 * State kept for the whole process. Vite re-runs configureServer after a restart
 * (e.g. a change in vite.config.ts) and creates the new server before closing the old one.
 * Port 2137 and the LED clock are therefore opened only once and reused.
 */
type OkoProcessState = {
    handler: RequestHandler | null;
    backendServer?: http.Server;
    clockStarted?: boolean;
};
const okoState: OkoProcessState = ((globalThis as { __oko?: OkoProcessState }).__oko ??= {handler: null});

/**
 * Runs the backend (Express) inside the Vite process:
 * - loads backend/src/createApp.ts with ssrLoadModule (TypeScript, no tsx needed),
 * - listens on the backend port (2137), so the frontend works without changes,
 * - reloads the app after a change in backend/src, without restarting Vite.
 */
function okoBackend(): Plugin {
    return {
        name: "oko-backend",
        apply: "serve",
        async configureServer(server: ViteDevServer) {
            let port = 2137;

            const load = async () => {
                const mod = await server.ssrLoadModule(path.join(BACKEND_SRC, "createApp.ts"));
                okoState.handler = mod.createApp();
                port = mod.PORT;
            };

            try {
                await load();
            } catch (e) {
                server.config.logger.error(`[oko-backend] failed to load backend: ${e}`);
            }

            if (!okoState.backendServer) {
                const backendServer = http.createServer((req, res) => {
                    if (okoState.handler) {
                        okoState.handler(req, res);
                    } else {
                        res.statusCode = 503;
                        res.end("Backend not loaded (see the runner console)");
                    }
                });
                backendServer.on("error", (e: NodeJS.ErrnoException) => {
                    server.config.logger.error(e.code === "EADDRINUSE"
                        ? `[oko-backend] port ${port} is in use (is another backend running?)`
                        : `[oko-backend] server error: ${e}`);
                });
                backendServer.listen(port, () => server.config.logger.info(`[oko-backend] backend: http://localhost:${port}`));
                okoState.backendServer = backendServer;
            }

            // Hot reload of the backend after a change in backend/src
            server.watcher.add(BACKEND_SRC);
            let timer: NodeJS.Timeout | undefined;
            server.watcher.on("change", (file) => {
                if (!file.startsWith(BACKEND_SRC)) return;
                clearTimeout(timer);
                timer = setTimeout(async () => {
                    server.moduleGraph.invalidateAll();
                    try {
                        await load();
                        server.config.logger.info(`[oko-backend] backend reloaded (${path.relative(BACKEND_SRC, file)})`);
                    } catch (e) {
                        server.config.logger.error(`[oko-backend] reload error, keeping the previous version: ${e}`);
                    }
                }, 100);
            });

            // The LED clock starts once per process (it controls hardware, so it is not reloaded)
            if (!okoState.clockStarted) {
                okoState.clockStarted = true;
                server.ssrLoadModule(path.join(BACKEND_SRC, "startPixelClock.ts"))
                    .then(mod => mod.startPixelClock())
                    .catch(e => server.config.logger.warn(`[oko-backend] LED clock not started: ${e}`));
            }
        }
    };
}

export default defineConfig({
    root: FRONTEND_DIR,
    base: "./",
    server: {
        host: "0.0.0.0",
        port: 8080
    },
    plugins: [okoBackend()]
});
