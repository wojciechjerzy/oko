import {Request, Response} from "express";
import {ConfigError} from "./ConfigError.js";
import {readConfig, writeConfig} from "./configStore.js";
import {features, isFeatureName} from "./features.js";
import {longPoll, notify} from "../longPoll.js";

const configTopic = (name: string) => `config:${name}`;

/** GET /config/:name — aktualne ustawienia funkcji. */
export function configGetEndpoint() {
    return async (req: Request<{ name: string }>, res: Response) => {
        const {name} = req.params;
        if (!isFeatureName(name)) {
            res.status(404).json({error: `Nieznana funkcja: ${name}`});
            return;
        }
        try {
            res.json(await readConfig(name, features[name].defaults));
        } catch (e) {
            res.status(500).json({error: `Nie udało się odczytać ustawień: ${e}`});
        }
    };
}

/** PUT /config/:name — sprawdza i zapisuje ustawienia funkcji. Odpowiedź: `{config, message}`. */
export function configPutEndpoint() {
    return async (req: Request<{ name: string }>, res: Response) => {
        const {name} = req.params;
        if (!isFeatureName(name)) {
            res.status(404).json({error: `Nieznana funkcja: ${name}`});
            return;
        }
        const body = req.body && typeof req.body === "object" ? req.body : {};
        try {
            const {config, message} = await features[name].validate(body);
            await writeConfig(name, config);
            notify(configTopic(name));
            res.json({config, message});
        } catch (e) {
            if (e instanceof ConfigError) {
                res.status(400).json({error: e.message});
            } else {
                res.status(500).json({error: `Nie udało się zapisać ustawień: ${e}`});
            }
        }
    };
}

/**
 * GET /config/:name/wait?since=<version> — wstrzymane żądanie (long polling):
 * odpowiada `{config, version}`, gdy ustawienia się zmienią, albo po ~25 s bez zmiany.
 */
export function configWaitEndpoint() {
    return async (req: Request<{ name: string }>, res: Response) => {
        const {name} = req.params;
        if (!isFeatureName(name)) {
            res.status(404).json({error: `Nieznana funkcja: ${name}`});
            return;
        }
        await longPoll(req, res, configTopic(name), async () => ({config: await readConfig(name, features[name].defaults)}));
    };
}
