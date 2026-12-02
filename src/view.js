import { MaterialError, renderFormula } from "./formula.js";
import { validateCatalog } from "./content.js";

const views = new WeakMap();
const documentKeys = new WeakMap();
let radioGroupNumber = 0;

const guardNames = {
  p1: "Страж, вариант 1",
  p2: "Страж, вариант 2",
};

const roomNames = {
  intro: "Древняя библиотека",
  "guard-1": "Каменный хранитель",
  "guard-2": "Хранитель знаний",
  boss: "Общий босс",
};

const screenTitles = {
  home: "MatanForge",
  intro: "Обучающая комната",
  introDone: "Шаг выполнен",
  fork: "Выберите стража",
  guard: "Встреча со стражем",
  guardLocked: "Ответ зафиксирован",
  guardReview: "Разбор задачи стража",
  boss: "Общий босс",
  bossLocked: "Ответ зафиксирован",
  bossReview: "Разбор задачи босса",
  result: "Итог текущего забега",
  materialError: "Не удалось открыть материал",
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function required(condition) {
  if (!condition) throw new MaterialError("Не удалось открыть материал");
}

function requiredText(text) {
  required(typeof text === "string" && text.trim().length > 0);
  return text;
}

function taskOf(pair, room) {
  const task = pair?.[room];
  required(task);
  return task;
}

function pairOf(catalog, id) {
  required((id === "p1" || id === "p2") && Array.isArray(catalog?.pairs));
  const pair = catalog.pairs.find((entry) => entry?.id === id);
  required(pair);
  return pair;
}

function optionsOf(task) {
  required(Array.isArray(task?.options) && task.options.length >= 2);
  for (const option of task.options) {
    required(typeof option?.id === "string" && option.id && option.value);
  }
  return task.options;
}

function answerOf(task, id) {
  const answer = optionsOf(task).find((option) => option.id === id);
  required(answer);
  return answer;
}

function formulaLine(formula) {
  const line = element("span", "formula-line");
  line.append(renderFormula(formula));
  return line;
}

function solutionOf(task) {
  required(Array.isArray(task?.steps) && task.steps.length);
  const list = element("ol", "solution-steps");
  for (const step of task.steps) {
    required(Array.isArray(step?.lines) && step.lines.length);
    const item = element("li");
    for (const line of step.lines) item.append(formulaLine(line));
    item.append(element("p", "step-reason", requiredText(step.reason)));
    list.append(item);
  }
  return list;
}

function solutionScroll(task, reviewing = false) {
  const scroll = element("section", reviewing ? "game-scroll game-review" : "game-scroll");
  const body = element("div", "scroll-body");
  body.setAttribute("role", "region");
  body.setAttribute("aria-label", "Шаги решения");
  body.append(solutionOf(task));
  scroll.append(element("h2", "scroll-title", "Свиток решения"), body);
  return scroll;
}

function openBook(leftTitle, rightTitle) {
  const book = element("section", "game-book game-task");
  const left = element("div", "book-page");
  const right = element("div", "book-page");
  left.dataset.page = "left";
  right.dataset.page = "right";
  left.append(element("h2", "book-title", leftTitle));
  if (rightTitle) right.append(element("h2", "book-title", rightTitle));
  book.append(left, right);
  return { book, left, right };
}

function encounterNotes(room, { goal, status, next, outcome }) {
  const panel = element("aside", "game-panel game-encounter");
  panel.append(
    element("h2", "encounter-title", room === "intro" ? "Путевой журнал" : "Досье противника"),
    element("p", "encounter-name", roomNames[room]),
  );
  const details = element("dl", "encounter-details");
  details.append(element("dt", "", "Текущая цель"), element("dd", "", goal));
  details.append(element("dt", "", "Состояние"));
  const state = element("dd", "encounter-status", status);
  if (outcome) state.append(outcome);
  details.append(state);
  panel.append(details, element("p", "encounter-next", next));
  return panel;
}

function button(type, text, epoch, { disabled = false, pairId, secondary = false } = {}) {
  const control = element("button", secondary ? "game-button game-button-secondary" : "game-button");
  control.type = "button";
  control.disabled = disabled;
  control.dataset.command = type;
  control.dataset.epoch = String(epoch);
  if (pairId) {
    control.dataset.pairId = pairId;
    control.setAttribute("aria-label", `Выбрать стража, вариант ${pairId[1]}`);
  }
  if (type === "ATTACK") {
    const icon = element("span", "action-icon", "⚔");
    icon.setAttribute("aria-hidden", "true");
    control.append(icon, " ");
  }
  control.append(text);
  return control;
}

function actionBar(actions) {
  const bar = element("div", "game-actions");
  for (const slot of ["commit", "reveal", "continue", "secondary"]) {
    const position = element("div", "action-slot");
    position.dataset.slot = slot;
    if (actions[slot]) position.append(actions[slot]);
    bar.append(position);
  }
  return bar;
}

function answers(task, selected, locked, groupName, epoch, correct = null) {
  const options = optionsOf(task);
  if (selected !== null) required(options.some((option) => option.id === selected));
  const group = element("fieldset", "answer-group");
  group.disabled = locked;
  group.append(element("legend", "", correct ? "Разбор ответа" : locked ? "Зафиксированный выбор" : "Варианты ответа"));
  const grid = element("div", "answer-grid");
  for (const [index, option] of options.entries()) {
    const row = element("div", "answer-option");
    const input = element("input", "answer-radio");
    const id = `${groupName}-${index}`;
    input.id = id;
    input.type = "radio";
    input.name = groupName;
    input.value = option.id;
    input.dataset.epoch = String(epoch);
    input.checked = option.id === selected;
    const card = element("label", "answer-card");
    card.htmlFor = id;
    card.append(formulaLine(option.value));
    const marks = [];
    const isCorrect = option.id === correct;
    if (input.checked) {
      marks.push(locked ? "Ваш ответ" : "Выбрано");
      if (correct && !isCorrect) marks.push("неверно");
    }
    if (isCorrect) {
      marks.push("Правильный ответ");
      card.dataset.answerState = "correct";
    } else if (correct && input.checked) {
      card.dataset.answerState = "incorrect";
    }
    const status = element("span", "answer-status", marks.join(" · "));
    if (!marks.length) status.setAttribute("aria-hidden", "true");
    card.append(status);
    row.append(input, card);
    grid.append(row);
  }
  group.append(grid);
  return group;
}

function roomIcon(iconName, fallback) {
  const icon = element("span", "room-icon", fallback);
  icon.dataset.icon = iconName;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function mapNode(id, status, control) {
  const names = {
    intro: "Обучение",
    ...guardNames,
    boss: "Общий босс",
  };
  const statuses = {
    current: "Текущая комната",
    visited: "Посещено",
    available: "Доступно",
    unavailable: "Недоступно в этом забеге",
  };
  const [icon, fallback] = id === "intro" ? ["book", "▤"] : id === "boss" ? ["crown", "♛"] : ["shield", "◆"];
  const room = element("div", "map-node");
  room.dataset.node = id;
  room.dataset.status = status;
  if (status === "current") room.setAttribute("aria-current", "step");
  room.append(roomIcon(icon, fallback), element("span", "map-name", names[id]), element("span", "map-status", statuses[status]));
  if (control) room.append(control);
  return room;
}

function mapLinks(level, chosen) {
  const row = element("div", "map-links");
  row.dataset.links = level;
  row.setAttribute("aria-hidden", "true");
  for (const pairId of ["p1", "p2"]) {
    const line = element("span", "map-link");
    line.dataset.route = pairId;
    if (chosen === pairId) line.dataset.active = "true";
    row.append(line);
  }
  return row;
}

function mapFor(state) {
  const { phase, pairId, epoch } = state;
  if (phase === "home" || phase === "materialError") return null;
  const inIntro = phase === "intro" || phase === "introDone";
  const atFork = phase === "fork";
  const bossVisible = phase.startsWith("boss") || phase === "result";
  const map = element("nav", "game-panel game-map");
  map.setAttribute("aria-label", "Карта приключения");
  const tree = element("div", "map-tree");
  tree.append(mapNode("intro", phase === "intro" ? "current" : "visited"));
  if (!inIntro) {
    tree.append(mapLinks("guards", pairId));
    for (const id of ["p1", "p2"]) {
      let status = "unavailable";
      let control;
      if (atFork) {
        status = "available";
        control = button("CHOOSE", "Выбрать стража", epoch, { pairId: id });
      } else if (id === pairId) {
        status = bossVisible ? "visited" : "current";
      }
      tree.append(mapNode(id, status, control));
    }
  }
  if (bossVisible) {
    tree.append(mapLinks("boss", pairId), mapNode("boss", phase === "result" ? "visited" : "current"));
  }
  map.append(element("h2", "map-title", "Карта маршрута"), tree);
  return map;
}

function sceneFor(room) {
  const scene = element("figure", "game-scene");
  scene.dataset.room = room;
  for (const sprite of room === "intro" ? ["hero"] : ["hero", room]) {
    const layer = element("span", "scene-sprite");
    layer.dataset.sprite = sprite;
    layer.dataset.fighter = sprite === "hero" ? "Герой" : roomNames[room];
    layer.setAttribute("aria-hidden", "true");
    scene.append(layer);
  }
  scene.append(element("figcaption", "scene-caption", roomNames[room]));
  return scene;
}

function updateScene(view, room, reaction, epoch) {
  if (!room) {
    view.scene?.remove();
    view.scene = null;
    return;
  }
  const previousReview = view.scene?.dataset.reviewEpoch;
  if (view.scene?.dataset.room !== room || (reaction && previousReview !== undefined && previousReview !== String(epoch))) {
    view.scene?.remove();
    view.scene = sceneFor(room);
    view.main.prepend(view.scene);
  }
  if (reaction && view.scene.dataset.reviewEpoch !== String(epoch)) {
    // A new attribute value starts the CSS reaction once for this review.
    view.scene.dataset.reviewEpoch = String(epoch);
    view.scene.dataset.reaction = reaction;
  } else if (!reaction && view.scene.hasAttribute("data-reaction")) {
    delete view.scene.dataset.reviewEpoch;
    delete view.scene.dataset.reaction;
  }
}

function labeledFormula(title, value, outcome) {
  const item = element("div", "answer-summary-item");
  const description = element("dd");
  description.append(element("span", "result-encounter-outcome", outcome === "win" ? "Победа" : "Поражение"));
  description.append(formulaLine(value));
  item.append(element("dt", "", title), description);
  return item;
}

function outcomeText(outcome, room) {
  required(outcome === "win" || outcome === "loss");
  const text = room === "guard"
    ? (outcome === "win" ? "Победа над стражем" : "Поражение в бою со стражем")
    : (outcome === "win" ? "Победа в забеге" : "Поражение в забеге");
  const label = element("p", "outcome", text);
  label.dataset.outcome = outcome;
  return label;
}

function resultCard(result, catalog, heading) {
  const pair = pairOf(catalog, result?.pairId);
  const guardTask = taskOf(pair, "guard");
  const guard = answerOf(guardTask, result.guardAnswer);
  const boss = answerOf(taskOf(pair, "boss"), result.bossAnswer);
  const guardOutcome = guard.id === answerOf(guardTask, guardTask.correctId).id ? "win" : "loss";
  const card = element("section", "game-panel result-card");
  card.dataset.route = pair.id;
  if (heading) card.append(element("h2", "", heading));
  const route = element("p", "result-route");
  route.append(roomIcon("shield", "◆"), guardNames[pair.id]);
  card.append(outcomeText(result.outcome), route);
  const summary = element("dl", "answer-summary");
  summary.append(
    labeledFormula("Ответ стражу", guard.value, guardOutcome),
    labeledFormula("Ответ боссу", boss.value, result.outcome),
  );
  card.append(summary);
  return card;
}

function homeContent(content, state, catalog) {
  const panel = element("section", "game-panel game-task");
  panel.append(element("p", "game-goal", "Повторите второй замечательный предел"));
  content.append(panel, actionBar({ commit: button("START", "Начать приключение", state.epoch) }));
  const notes = {
    empty: "Сохранённых результатов пока нет",
    invalid: "Не удалось прочитать сохранённый результат",
    unavailable: "Не удалось открыть сохранённый результат. Можно начать забег",
  };
  if (validateCatalog(catalog).length) {
    content.append(element("p", "saved-note", "Не удалось открыть материал"));
  } else if (state.last?.kind === "ok") {
    content.append(resultCard(state.last.result, catalog, "Последний сохранённый результат"));
  } else {
    content.append(element("p", "saved-note", notes[state.last?.kind] ?? notes.empty));
  }
}

function introContent(content, state, catalog, groupName) {
  const intro = catalog?.intro;
  const task = intro?.example;
  required(task);
  const completed = state.phase === "introDone";
  const { book, left, right } = openBook("Разобранный пример", "Повторите шаг");
  left.append(formulaLine(task.prompt));
  right.append(formulaLine(intro.repeatPrompt));
  const hint = element("aside", "hint-panel");
  required(Array.isArray(intro.hint?.lines));
  hint.append(element("h3", "", "Подсказка"), element("p", "", requiredText(intro.hint.text)));
  for (const line of intro.hint.lines) hint.append(formulaLine(line));
  left.append(hint);

  const selected = completed ? answerOf(task, task.correctId).id : state.selected;
  right.append(answers(task, selected, completed, groupName, state.epoch, completed ? selected : null));
  if (state.retry) {
    const feedback = element("p", "task-feedback", "Попробуйте ещё раз");
    feedback.setAttribute("role", "status");
    right.append(feedback);
  }
  const notes = encounterNotes("intro", {
    goal: "Разберите замену переменной на примере.",
    status: completed ? "Шаг выполнен" : "Повтор шага",
    next: completed ? "Продолжите путь к развилке." : "Выберите вариант и повторите шаг.",
  });
  const actions = completed
    ? { continue: button("CONTINUE", "Продолжить путь", state.epoch) }
    : { commit: button("CHECK", "Повторить шаг", state.epoch, { disabled: selected === null }) };
  content.append(solutionScroll(task), book, notes, actionBar(actions));
}

function encounterContent(content, state, catalog, groupName) {
  const isBoss = state.phase.startsWith("boss");
  const room = isBoss ? "boss" : "guard";
  const pair = pairOf(catalog, state.pairId);
  const task = taskOf(pair, room);
  const locked = state.phase.endsWith("Locked");
  const reviewing = state.phase.endsWith("Review");
  const sceneRoom = isBoss ? "boss" : `guard-${pair.id[1]}`;
  const { book, left, right } = openBook("Найдите предел");
  left.append(formulaLine(task.prompt));

  const selected = locked || reviewing ? answerOf(task, state[`${room}Answer`]).id : state.selected;
  const correct = reviewing ? answerOf(task, task.correctId).id : null;
  right.append(answers(task, selected, locked || reviewing, groupName, state.epoch, correct));
  if (!reviewing) {
    const notes = encounterNotes(sceneRoom, {
      goal: "Вычислите предел.",
      status: locked ? "Ответ зафиксирован" : selected ? "Ответ выбран" : "Ожидание ответа",
      next: locked ? "Откройте разбор кнопкой «Изучить результат»." : "Выберите вариант и зафиксируйте ответ.",
    });
    const actions = locked
      ? { reveal: button("REVEAL", "Изучить результат", state.epoch) }
      : { commit: button("ATTACK", "Атаковать", state.epoch, { disabled: selected === null }) };
    content.append(book, notes, actionBar(actions));
    return { room: sceneRoom };
  }

  const reaction = selected === correct ? "win" : "loss";
  const notes = encounterNotes(sceneRoom, {
    goal: "Проследите преобразование в свитке.",
    outcome: outcomeText(reaction, room),
    next: isBoss ? "Откройте итог забега." : "Продолжите путь к общему боссу.",
  });
  const onward = isBoss
    ? button("FINISH", "Подвести итоги", state.epoch)
    : button("CONTINUE", "Продолжить путь", state.epoch);
  content.append(solutionScroll(task, true), book, notes, actionBar({ continue: onward }));
  return { room: sceneRoom, reaction };
}

function resultContent(content, state, catalog) {
  const pair = pairOf(catalog, state.pairId);
  const boss = taskOf(pair, "boss");
  const correct = answerOf(boss, boss.correctId);
  const card = resultCard({
    pairId: pair.id,
    guardAnswer: state.guardAnswer,
    bossAnswer: state.bossAnswer,
    outcome: state.bossAnswer === correct.id ? "win" : "loss",
  }, catalog);
  required(state.write === "ok" || state.write === "failed");
  card.append(element("p", "saved-note", state.write === "ok" ? "Результат сохранён" : "Не удалось сохранить этот результат"));
  content.append(card);
  if (state.write === "failed" && state.last?.kind === "ok") {
    content.append(resultCard(state.last.result, catalog, "Предыдущий сохранённый результат"));
  }
  content.append(actionBar({
    continue: button("RESTART", "Новое приключение", state.epoch),
    secondary: button("HOME", "Завершить игру", state.epoch, { secondary: true }),
  }));
}

function nextContent(state, catalog, groupName) {
  const content = element("div", "screen-content");
  let scene = {};
  switch (state.phase) {
    case "home":
      homeContent(content, state, catalog);
      break;
    case "intro":
    case "introDone":
      introContent(content, state, catalog, groupName);
      scene = { room: "intro" };
      break;
    case "fork":
      break;
    case "guard":
    case "guardLocked":
    case "guardReview":
    case "boss":
    case "bossLocked":
    case "bossReview":
      scene = encounterContent(content, state, catalog, groupName);
      break;
    case "result":
      resultContent(content, state, catalog);
      break;
    case "materialError":
      content.append(actionBar({ continue: button("HOME", "Вернуться к началу", state.epoch) }));
      break;
    default:
      throw new MaterialError("Не удалось открыть материал");
  }
  return { content, ...scene };
}

function activeKey(event) {
  if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
    return event.code || (event.key === "Enter" ? "Enter" : "Space");
  }
  return null;
}

function keysFor(doc) {
  let keys = documentKeys.get(doc);
  if (!keys) {
    keys = new Set();
    doc.addEventListener("keyup", (event) => keys.delete(activeKey(event)), true);
    doc.defaultView?.addEventListener("blur", () => keys.clear());
    documentKeys.set(doc, keys);
  }
  return keys;
}

function pointerClick(event, down, button) {
  const fromDown = down?.button === button
    && (event.pointerId === undefined || event.pointerId === down.id);
  const type = event.pointerType
    || (event.detail > 0 && (fromDown ? down.type : event.sourceCapabilities?.firesTouchEvents ? "touch" : "mouse"));
  if (!type) return null;
  const source = type === "touch" && fromDown ? down : event;
  return { x: source.x ?? source.clientX, y: source.y ?? source.clientY, type, time: performance.now() };
}

function installInputs(root, view) {
  const keys = keysFor(root.ownerDocument);
  root.addEventListener("keydown", (event) => {
    const key = activeKey(event);
    if (key === null) return;
    if (event.repeat || keys.has(key)) event.preventDefault();
    keys.add(key);
  }, true);

  root.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    view.pointerDown = {
      button: event.target.closest?.("button[data-command]"),
      id: event.pointerId,
      type: event.pointerType,
      x: event.clientX,
      y: event.clientY,
    };
  }, true);
  root.addEventListener("pointercancel", (event) => {
    if (view.pointerDown?.id === event.pointerId) view.pointerDown = null;
  }, true);

  root.addEventListener("click", (event) => {
    const control = event.target.closest?.("button[data-command]");
    const down = view.pointerDown;
    view.pointerDown = null;
    const radio = event.target.closest?.("input.answer-radio:checked:not(:disabled)");
    if (radio && Number(radio.dataset.epoch) === view.epoch) {
      // Re-selecting a checked label can forward a click without moving focus.
      radio.focus({ preventScroll: true });
      return;
    }
    if (!control || !root.contains(control) || control.disabled || Number(control.dataset.epoch) !== view.epoch) return;
    const pointer = pointerClick(event, down, control);
    if (pointer) {
      const previous = view.lastActivation;
      const nearPrevious = previous?.type === pointer.type
        && pointer.time - previous.time <= 600
        && Math.hypot(pointer.x - previous.x, pointer.y - previous.y) <= 16;
      if (event.detail > 1 || nearPrevious) {
        event.preventDefault();
        return;
      }
    }
    const epoch = view.epoch;
    const command = { type: control.dataset.command, epoch };
    if (control.dataset.pairId) command.pairId = control.dataset.pairId;
    view.send(command);
    if (pointer && view.epoch !== epoch) view.lastActivation = pointer;
  });

  root.addEventListener("change", (event) => {
    const input = event.target;
    if (!input.matches?.("input.answer-radio:checked:not(:disabled)") || Number(input.dataset.epoch) !== view.epoch) return;
    input.focus({ preventScroll: true });
    view.send({ type: "SELECT", epoch: view.epoch, optionId: input.value });
  });
}

function createView(root, groupName) {
  const screen = element("div", "game-screen");
  const header = element("header", "game-header");
  const brand = element("span", "game-brand");
  const emblem = element("span", "brand-emblem", "◇");
  emblem.setAttribute("aria-hidden", "true");
  brand.append(emblem, "MatanForge");
  const heading = element("h1", "screen-title");
  heading.tabIndex = -1;
  header.append(brand, heading);
  const layout = element("div", "game-layout");
  const main = element("div", "game-main");
  const content = element("div", "screen-content");
  main.append(content);
  layout.append(main);
  screen.append(header, layout);

  const updateScrollTarget = (target) => {
    const overflows = target.matches(".scroll-body")
      ? target.scrollHeight > target.clientHeight
      : target.scrollWidth > target.clientWidth;
    if (overflows) {
      target.tabIndex = 0;
    } else {
      target.removeAttribute("tabindex");
    }
  };
  const resize = typeof ResizeObserver === "function"
    ? new ResizeObserver((entries) => entries.forEach(({ target }) => updateScrollTarget(target)))
    : null;
  const view = { groupName, screen, brand, heading, layout, main, content, resize, updateScrollTarget };
  installInputs(root, view);
  views.set(root, view);
  return view;
}

export function render(root, state, catalog, send) {
  let view = views.get(root);
  const groupName = view?.groupName ?? `matanforge-answers-${++radioGroupNumber}`;
  const changed = view?.epoch !== state.epoch || view?.phase !== state.phase;
  // Validate the incoming screen off DOM so main can recover without a partial frame.
  const next = nextContent(state, catalog, groupName);
  const map = changed ? mapFor(state) : null;
  view ??= createView(root, groupName);
  const oldFocus = root.ownerDocument.activeElement;
  const restoreRadio = !changed && oldFocus?.matches(".answer-radio") && root.contains(oldFocus);
  const restoreCommand = !changed && oldFocus?.matches("button[data-command]") && root.contains(oldFocus)
    ? oldFocus.dataset.command
    : null;
  const previousScroll = !changed && view.content.querySelector(".scroll-body");
  const scrollPosition = previousScroll ? previousScroll.scrollTop : 0;
  const restoreScrollFocus = previousScroll && oldFocus === previousScroll;

  view.send = send;
  view.epoch = state.epoch;
  view.phase = state.phase;
  view.screen.dataset.phase = state.phase;
  if (changed) {
    view.heading.textContent = state.phase === "intro" || state.phase === "guard"
      ? roomNames[next.room]
      : screenTitles[state.phase];
    view.brand.setAttribute("aria-hidden", String(state.phase === "home"));
    view.map?.remove();
    if (map) view.layout.prepend(map);
    view.map = map;
  }
  view.content.replaceWith(next.content);
  view.content = next.content;
  if (next.room) {
    view.layout.dataset.room = next.room;
  } else {
    delete view.layout.dataset.room;
  }
  view.layout.dataset.backdrop = next.room ?? (state.phase === "result" ? "boss" : "intro");
  updateScene(view, next.room, next.reaction, state.epoch);
  if (!root.contains(view.screen)) root.replaceChildren(view.screen);

  view.resize?.disconnect();
  for (const target of view.content.querySelectorAll(".formula-line, .scroll-body")) {
    view.updateScrollTarget(target);
    view.resize?.observe(target);
  }
  const scroll = view.content.querySelector(".scroll-body");
  if (scroll) scroll.scrollTop = scrollPosition;

  if (changed) {
    view.heading.focus();
  } else if (restoreRadio) {
    view.content.querySelector(".answer-radio:checked:not(:disabled)")?.focus({ preventScroll: true });
  } else if (restoreScrollFocus && scroll?.hasAttribute("tabindex")) {
    scroll.focus({ preventScroll: true });
  } else if (restoreCommand) {
    for (const control of view.content.querySelectorAll("button[data-command]")) {
      if (control.dataset.command === restoreCommand && !control.disabled) {
        control.focus({ preventScroll: true });
        break;
      }
    }
  }
}
