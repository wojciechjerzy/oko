import express from "express";
import cors from "cors";
import * as path from "path";
import {fileURLToPath} from "url";
import {addressEndpoint} from "./addressEndpoint.js";
import {configGetEndpoint, configPutEndpoint, configWaitEndpoint} from "./config/configEndpoints.js";
import {spotifyRouter} from "./spotify/spotifyRouter.js";
import {pageRouter} from "./page/pageRouter.js";
import {info} from "./info.js";
import {light} from "./light.js";
import {shutdown} from "./shutdown.js";
import {upgrade} from "./upgrade.js";
import {photosGetEndpoint} from "./photosGetEndpoint.js";
import {wifiGetEndpoint} from "./wifiGetEndpoint.js";
import {wifiPostEndpoint} from "./wifiPostEndpoint.js";
import {wifisEndpoint} from "./wifisEndpoint.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");

export const PORT = 2137;

/**
 * Builds the Express app without listening on a port.
 * Used by index.ts (standalone backend) and by the runner (Vite).
 */
export function createApp() {
    const app = express();
    app.use(express.json());
    app.use(cors());

    app.get("/address", addressEndpoint());
    app.get("/config/:name", configGetEndpoint());
    app.get("/config/:name/wait", configWaitEndpoint());
    app.put("/config/:name", configPutEndpoint());
    app.use("/spotify", spotifyRouter());
    app.use("/page", pageRouter());
    app.get("/info", info());
    app.get("/light", light());
    app.get("/shutdown", shutdown());
    app.get("/upgrade", upgrade(REPO_ROOT));
    app.get("/photo", photosGetEndpoint());
    app.get("/wifi", wifiGetEndpoint());
    app.post("/wifi", wifiPostEndpoint());
    app.get("/wifis", wifisEndpoint());

    return app;
}
