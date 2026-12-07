import * as fs from "fs/promises";
import * as path from "path";
import {fileURLToPath} from "url";

/**
 * Ustawienia OKO trzymamy w plikach JSON, po jednym na funkcję: `packages/backend/config/<nazwa>.json`.
 * Katalog jest w `.gitignore`, bo to dane konkretnego urządzenia.
 */
export const CONFIG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../config");

function configPath(name: string) {
    return path.join(CONFIG_DIR, `${name}.json`);
}

export async function readConfig<T extends object>(name: string, defaults: T): Promise<T> {
    try {
        const stored = JSON.parse(await fs.readFile(configPath(name), "utf8"));
        return {...defaults, ...stored};
    } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") {
            return defaults;
        }
        throw e;
    }
}

/** Zapis przez plik tymczasowy i `rename`, żeby przerwany zapis nie zostawił uszkodzonego JSON-a. */
export async function writeConfig<T extends object>(name: string, value: T): Promise<void> {
    await fs.mkdir(CONFIG_DIR, {recursive: true});
    const file = configPath(name);
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value, null, 2) + "\n", "utf8");
    await fs.rename(tmp, file);
}
