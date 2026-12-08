import {
    BrightnessController,
    Button,
    ClockController,
    CommunicationController,
    ConfigController,
    Data,
    MenuController,
    ObservableValue,
    Page,
    PageSyncController,
    PhotoController,
    Root,
    SpotifyController,
    State
} from "./index";
import {Cat, Clock, Download, EllipsisVertical, Flame, Image, Moon, Music, Power, Settings, Sun, Watch} from "lucide";
import {icon} from "./utils/icon";

(async function () {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";


    const communicationController = new CommunicationController();
    const data: Data = localStorage.getItem("data") ? JSON.parse(localStorage.getItem("data")!) : {};
    const state: State = {
        menus: new ObservableValue<Button[][]>([]),
        page: new ObservableValue<Page>(data.page ?? "clock"),
        focusedElement: new ObservableValue<HTMLInputElement | undefined>(undefined),
        wifi: new ObservableValue<any>(undefined),
        brightness: new ObservableValue<number>(data.brightness ?? 100)
    };

    state.page.addListener((value) => {
        data.page = value;
        localStorage.setItem("data", JSON.stringify(data));
    })

    // Adres albumu był kiedyś w localStorage kiosku. Teraz ustawia się go w panelu administratora,
    // a trzyma backend. Przenosimy stary adres jeden raz.
    if (data.photosUrl) {
        communicationController.saveConfig("photos", {albumUrl: data.photosUrl})
            .then(() => {
                delete data.photosUrl;
                localStorage.setItem("data", JSON.stringify(data));
            })
            .catch(e => console.warn("Old album URL not migrated, will retry on next start", e));
    }

    state.wifi.value = await communicationController.fetchInfo();

    const menuController = new MenuController({state});
    menuController.addButtons([
        {
            name: icon(EllipsisVertical),
            onClick: () => {
                menuController.addButtons([
                    {
                        name: icon(EllipsisVertical),
                        onClick: (menu) => {
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Clock),
                        onClick: (menu) => {
                            state.page.value = "clock"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Watch),
                        onClick: (menu) => {
                            state.page.value = "analogClock"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Music),
                        onClick: (menu) => {
                            state.page.value = "spotify"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Image),
                        onClick: (menu) => {
                            state.page.value = "photos"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Moon),
                        onClick: (menu) => {
                            state.page.value = "moon"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Cat),
                        onClick: (menu) => {
                            state.page.value = "cat"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Flame),
                        onClick: (menu) => {
                            state.page.value = "fireplace"
                            menuController.removeMenu(menu)
                        }
                    }, {
                        name: icon(Settings),
                        onClick: (menu) => {
                            state.page.value = "settings"
                            menuController.removeMenu(menu)
                        }
                    },
                    {
                        name: icon(Download),
                        onClick: (menu) => {
                            fetch("http://localhost:2137/upgrade")
                            menuController.removeMenu(menu)
                        }
                    },
                    {
                        name: icon(Sun),
                        onClick: (menu) => {
                            state.page.value = "brightness"
                            menuController.removeMenu(menu)
                        }
                    },
                    {
                        name: icon(Power),
                        onClick: (menu) => {
                            fetch("http://localhost:2137/shutdown")
                            menuController.removeMenu(menu)
                        }
                    }
                ]);
            }
        }
    ])

    // Zmiana strony z panelu administratora (long polling) i zgłaszanie zmian z menu.
    new PageSyncController({state, communicationController}).start();

    const root: Root = document.createElement("root-component");
    root.controllers = {
        data,
        state,
        menuController,
        spotifyController: new SpotifyController({communicationController}),
        clockController: new ClockController(),
        brightnessController: new BrightnessController({communicationController, state, data}),
        communicationController,
        configController: new ConfigController({communicationController}),
        photoController: new PhotoController({communicationController})
    };
    document.body.appendChild(root);


    let prevWidth = NaN;
    let prevHeight = NaN;

    function updateSize() {
        if (prevWidth !== window.innerWidth || prevHeight !== window.innerHeight) {
            prevWidth = window.innerWidth
            prevHeight = window.innerHeight
            root.style.setProperty("--size", "" + Math.min(window.innerWidth, window.innerHeight));
        }
    }

    setInterval(() => updateSize(), 1000);
    updateSize();

})();