import { catalog, validateCatalog } from "./content.js";
import { initial, transition } from "./game.js";
import { readLast, writeLast } from "./storage.js";
import { render } from "./view.js";

const playerCommands = new Set([
  "START", "SELECT", "CHECK", "CONTINUE", "CHOOSE",
  "ATTACK", "REVEAL", "FINISH", "RESTART", "HOME",
]);

export function mount(root, c, getStore) {
  if (!(root instanceof HTMLElement)) {
    throw new TypeError("MatanForge: ожидается корневой элемент игры.");
  }

  const browserWindow = root.ownerDocument.defaultView;
  let session;

  function loadLast() {
    return validateCatalog(c).length === 0 ? readLast(c, getStore) : { kind: "empty" };
  }

  function reset() {
    const current = { state: initial(loadLast()) };
    session = current;
    root.replaceChildren();

    function reportMaterialError() {
      current.state = transition(current.state, {
        type: "MATERIAL_ERROR",
        epoch: current.state.epoch,
      }, c).state;
    }

    function draw() {
      try {
        render(root, current.state, c, send);
      } catch (error) {
        if (error?.name !== "MaterialError" || current.state.phase === "materialError") {
          throw error;
        }
        reportMaterialError();
        render(root, current.state, c, send);
      }
    }

    function send(event) {
      if (session !== current || !playerCommands.has(event?.type)
        || event.epoch !== current.state.epoch) {
        return;
      }

      const previous = current.state;
      const starting = (previous.phase === "home" && event.type === "START")
        || (previous.phase === "result" && event.type === "RESTART");
      if (starting && validateCatalog(c).length > 0) {
        reportMaterialError();
        draw();
        return;
      }

      const { state, effect } = transition(previous, event, c);
      current.state = state;
      if (effect?.type === "READ") {
        current.state = transition(state, {
          type: "LOADED",
          epoch: state.epoch,
          last: loadLast(),
        }, c).state;
      } else if (effect?.type === "SAVE") {
        const write = writeLast(effect.result, c, getStore);
        const last = write === "ok" ? { kind: "ok", result: effect.result } : loadLast();
        current.state = transition(state, {
          type: "STORED",
          epoch: state.epoch,
          write,
          last,
        }, c).state;
      }

      if (previous !== current.state) {
        draw();
      }
    }

    draw();
  }

  reset();
  browserWindow.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      reset();
    }
  });
}

const app = document.getElementById("app");
if (app === null && [...document.querySelectorAll('script[type="module"][src]')]
  .some((script) => script.src === import.meta.url)) {
  console.error("MatanForge: отсутствует корневой элемент #app.");
} else if (app !== null) {
  mount(app, catalog);
}
