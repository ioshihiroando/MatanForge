const mathNamespace = "http://www.w3.org/1998/Math/MathML";
const xmlnsNamespace = "http://www.w3.org/2000/xmlns/";
const tokenNames = new Set(["mi", "mn", "mo"]);
const binaryNames = new Set(["munder", "mfrac", "msup"]);
const xmlWhitespace = /^[\t\n\r ]*$/;

export class MaterialError extends Error {
  constructor(message = "Не удалось открыть материал") {
    super(message);
    this.name = "MaterialError";
  }
}

function invalidMath() {
  return new MaterialError("Недопустимая разметка формулы");
}

function isWhitespace(node) {
  return node.nodeType === Node.TEXT_NODE && xmlWhitespace.test(node.data);
}

function validateMathTree(root) {
  const pending = [root];
  while (pending.length > 0) {
    const element = pending.pop();
    const name = element.localName;
    if (element.namespaceURI !== mathNamespace || element.prefix) {
      throw invalidMath();
    }
    if (element !== root && element.attributes.length !== 0) {
      throw invalidMath();
    }

    if (tokenNames.has(name)) {
      if (!element.textContent.trim() ||
          Array.from(element.childNodes).some((node) => node.nodeType !== Node.TEXT_NODE)) {
        throw invalidMath();
      }
      continue;
    }

    if (element !== root && name !== "mrow" && !binaryNames.has(name)) {
      throw invalidMath();
    }
    if (!element.childElementCount || (binaryNames.has(name) && element.childElementCount !== 2)) {
      throw invalidMath();
    }
    for (const child of element.childNodes) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        pending.push(child);
      } else if (!isWhitespace(child)) {
        throw invalidMath();
      }
    }
  }
}

export function renderFormula(formula) {
  if (typeof formula?.mathml !== "string" || !formula.mathml.trim() ||
      typeof formula?.spoken !== "string" || !formula.spoken.trim()) {
    throw new MaterialError("У формулы отсутствует разметка или доступное прочтение");
  }

  const mathml = formula.mathml;
  if (/<\?|<!DOCTYPE\b/i.test(mathml)) {
    throw invalidMath();
  }

  const parsed = new DOMParser().parseFromString(mathml, "application/xml");
  const root = parsed.documentElement;
  if (root?.localName !== "math" || root.attributes.length !== 1 ||
      root.getAttributeNS(xmlnsNamespace, "xmlns") !== mathNamespace ||
      Array.from(parsed.childNodes).some((node) => node !== root && !isWhitespace(node))) {
    throw invalidMath();
  }
  validateMathTree(root);

  const wrapper = document.createElement("span");
  wrapper.className = "game-formula";
  const visual = document.importNode(root, true);
  visual.setAttribute("displaystyle", "true");
  visual.setAttribute("aria-hidden", "true");

  const spoken = document.createElement("span");
  spoken.className = "sr-only";
  spoken.textContent = formula.spoken;
  wrapper.append(visual, spoken);
  return wrapper;
}
