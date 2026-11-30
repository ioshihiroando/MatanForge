function emptyRun() {
  return {
    pairId: null,
    selected: null,
    retry: false,
    guardAnswer: null,
    bossAnswer: null,
    write: "none",
  };
}

export function initial(last) {
  return { phase: "home", epoch: 0, ...emptyRun(), last };
}

function enterPhase(state, phase, changes = {}, effect = null) {
  return {
    state: { ...state, ...changes, phase, epoch: state.epoch + 1 },
    effect,
  };
}

function currentExercise(state, catalog) {
  if (state.phase === "intro") {
    return catalog.intro.example;
  }
  if (state.phase === "guard" || state.phase === "boss") {
    const pair = catalog.pairs.find(({ id }) => id === state.pairId);
    return pair[state.phase];
  }
  return null;
}

export function transition(state, event, catalog) {
  const unchanged = { state, effect: null };
  if (event?.epoch !== state.epoch) {
    return unchanged;
  }

  const { phase, selected } = state;
  switch (event.type) {
    case "START":
      if (phase === "home") return enterPhase(state, "intro", emptyRun());
      break;

    case "SELECT": {
      const exercise = currentExercise(state, catalog);
      if (exercise?.options.some(({ id }) => id === event.optionId)) {
        return { state: { ...state, selected: event.optionId, retry: false }, effect: null };
      }
      break;
    }

    case "CHECK":
      if (phase === "intro" && selected !== null) {
        if (selected === catalog.intro.example.correctId) {
          return enterPhase(state, "introDone", { selected: null, retry: false });
        }
        return { state: { ...state, retry: true }, effect: null };
      }
      break;

    case "CONTINUE":
      if (phase === "introDone") return enterPhase(state, "fork");
      if (phase === "guardReview") return enterPhase(state, "boss");
      break;

    case "CHOOSE":
      if (phase === "fork" && (event.pairId === "p1" || event.pairId === "p2")) {
        return enterPhase(state, "guard", { pairId: event.pairId, selected: null });
      }
      break;

    case "ATTACK": {
      if (selected === null) break;
      if (phase === "guard") {
        return enterPhase(state, "guardLocked", { guardAnswer: selected, selected: null });
      }
      if (phase === "boss") {
        const result = {
          version: 1,
          pairId: state.pairId,
          guardAnswer: state.guardAnswer,
          bossAnswer: selected,
          outcome: selected === currentExercise(state, catalog).correctId ? "win" : "loss",
        };
        return enterPhase(state, "bossLocked", { bossAnswer: selected, selected: null }, {
          type: "SAVE",
          result,
        });
      }
      break;
    }

    case "REVEAL":
      if (phase === "guardLocked") return enterPhase(state, "guardReview");
      if (phase === "bossLocked") return enterPhase(state, "bossReview");
      break;

    case "FINISH":
      if (phase === "bossReview") return enterPhase(state, "result");
      break;

    case "RESTART":
      if (phase === "result") return enterPhase(state, "intro", emptyRun());
      break;

    case "HOME":
      if (phase === "result" || phase === "materialError") {
        return enterPhase(state, "home", emptyRun(), { type: "READ" });
      }
      break;

    case "MATERIAL_ERROR":
      if (phase !== "materialError") {
        return enterPhase(state, "materialError", { selected: null, retry: false });
      }
      break;

    case "LOADED":
      if (phase === "home") {
        return { state: { ...state, last: event.last }, effect: null };
      }
      break;

    case "STORED":
      if (phase === "bossLocked" && state.write === "none" &&
          (event.write === "ok" || event.write === "failed")) {
        return { state: { ...state, write: event.write, last: event.last }, effect: null };
      }
      break;
  }

  return unchanged;
}
