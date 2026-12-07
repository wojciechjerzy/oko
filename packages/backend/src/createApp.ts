import express from "express";
import cors from "cors";
import * as path from "path";
import {fileURLToPath} from "url";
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
const FRONTEND_DIST = path.resolve(__dirname, "../../frontend/dist");

export const PORT = 2137;

/**
 * Builds the Express app without listening on a port.
 * Used by index.ts (standalone backend) and by the runner (Vite).
 */
export function createApp() {
    const app = express();
    app.use(express.json());
    app.use(cors());

    app.get("/info", info());
    app.get("/light", light());
    app.get("/shutdown", shutdown());
    app.get("/upgrade", upgrade(REPO_ROOT));
    app.get("/photo", photosGetEndpoint());
    app.get("/wifi", wifiGetEndpoint());
    app.post("/wifi", wifiPostEndpoint());
    app.get("/wifis", wifisEndpoint());
    app.use(express.static(FRONTEND_DIST));

    return app;
}
