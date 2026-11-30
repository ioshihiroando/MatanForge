const KEY = "matanforge.lastResult";
const FIELDS = ["version", "pairId", "guardAnswer", "bossAnswer", "outcome"];
const getBrowserStore = () => window.localStorage;

export function validResult(result, catalog) {
  if (result === null || typeof result !== "object" || Array.isArray(result)) {
    return false;
  }

  if (Reflect.ownKeys(result).length !== FIELDS.length
    || !FIELDS.every((field) => Object.hasOwn(result, field))) {
    return false;
  }

  const { version, pairId, guardAnswer, bossAnswer, outcome } = result;
  if (version !== 1 || (pairId !== "p1" && pairId !== "p2")
    || typeof guardAnswer !== "string" || typeof bossAnswer !== "string") {
    return false;
  }

  const pair = catalog.pairs.find(({ id }) => id === pairId);
  return Boolean(pair
    && pair.guard.options.some(({ id }) => id === guardAnswer)
    && pair.boss.options.some(({ id }) => id === bossAnswer)
    && outcome === (bossAnswer === pair.boss.correctId ? "win" : "loss"));
}

export function readLast(catalog, getStore = getBrowserStore) {
  let raw;
  try {
    raw = getStore().getItem(KEY);
  } catch {
    return { kind: "unavailable" };
  }

  if (raw === null) {
    return { kind: "empty" };
  }

  try {
    const result = JSON.parse(raw);
    return validResult(result, catalog) ? { kind: "ok", result } : { kind: "invalid" };
  } catch {
    return { kind: "invalid" };
  }
}

export function writeLast(result, catalog, getStore = getBrowserStore) {
  try {
    if (!validResult(result, catalog)) {
      return "failed";
    }

    const record = Object.fromEntries(FIELDS.map((field) => [field, result[field]]));
    const raw = JSON.stringify(record);
    getStore().setItem(KEY, raw);
    return "ok";
  } catch {
    return "failed";
  }
}
