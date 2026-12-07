import {createApp, PORT} from "./createApp.js";
import {startPixelClock} from "./startPixelClock.js";

createApp().listen(PORT, () => console.log(`Sleep server listening on http://localhost:${PORT}`));

await startPixelClock();
