import {PixelClock} from "./PixelClock.js";

export async function startPixelClock() {
    await new PixelClock({numberOfPixels: 44})
        .initialize()
        .then(clock => clock.start())
        .catch(() => console.log("Clock not working"));
}
