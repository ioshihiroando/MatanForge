const mathNamespace = "http://www.w3.org/1998/Math/MathML";

function token(tag, markup, spoken = markup) {
  return { markup: `<${tag}>${markup}</${tag}>`, spoken };
}

function row(...parts) {
  return {
    markup: `<mrow>${parts.map((part) => part.markup).join("")}</mrow>`,
    spoken: parts.map((part) => part.spoken).join(" "),
  };
}

function formula(expression, spoken = expression.spoken) {
  return {
    mathml: `<math xmlns="${mathNamespace}">${expression.markup}</math>`,
    spoken,
  };
}

const number = (value) => token("mn", String(value));
const operator = (markup, spoken) => token("mo", markup, spoken);
const x = token("mi", "x", "икс");
const u = token("mi", "u", "у");
const e = token("mi", "e", "число Эйлера");
const zero = number(0);
const one = number(1);
const two = number(2);
const equals = operator("=", "равно");
const greater = operator(">", "больше");
const less = operator("&lt;", "меньше");
const plus = operator("+", "плюс");
const times = operator("·", "умножить на");
const tendsTo = operator("→", "стремится к");
const implies = operator("⇒", "следовательно,");

function parentheses(expression) {
  return {
    markup: `<mrow><mo>(</mo>${expression.markup}<mo>)</mo></mrow>`,
    spoken: `открывается скобка, ${expression.spoken}, закрывается скобка`,
  };
}

function fraction(numerator, denominator) {
  return {
    markup: `<mfrac>${numerator.markup}${denominator.markup}</mfrac>`,
    spoken: `дробь, числитель ${numerator.spoken}, знаменатель ${denominator.spoken}, конец дроби`,
  };
}

function power(base, exponent) {
  return {
    markup: `<msup>${base.markup}${exponent.markup}</msup>`,
    spoken: `${base.spoken} в степени с показателем ${exponent.spoken}, конец показателя`,
  };
}

function limit(variable, expression) {
  const approach = row(variable, tendsTo, zero);
  return {
    markup: `<mrow><munder><mo>lim</mo>${approach.markup}</munder>${expression.markup}</mrow>`,
    spoken: `предел при ${variable.spoken}, стремящемся к нулю, от выражения ${expression.spoken}`,
  };
}

function coefficientTimes(coefficient, variable) {
  return {
    markup: `<mrow>${coefficient.markup}${variable.markup}</mrow>`,
    spoken: `${coefficient.spoken} умножить на ${variable.spoken}`,
  };
}

function exercise(id, a, b, options, correctId) {
  const coefficientA = number(a);
  const coefficientB = number(b);
  const product = number(a * b);
  const ax = coefficientTimes(coefficientA, x);
  const base = row(one, plus, ax);
  const originalExponent = fraction(coefficientB, x);
  const expression = power(parentheses(base), originalExponent);
  const givenLimit = limit(x, expression);
  const solvedForX = fraction(u, coefficientA);
  const substitutedExponent = fraction(coefficientB, solvedForX);
  const simplifiedExponent = fraction(product, u);
  const substitutedBase = parentheses(row(one, plus, u));
  const substituted = power(substitutedBase, simplifiedExponent);
  const standard = power(substitutedBase, fraction(one, u));
  const standardPowered = power(parentheses(standard), product);
  const standardLimit = limit(u, standard);
  const poweredLimit = power(parentheses(standardLimit), product);
  const nonzero = operator("≠", "не равно");
  const absoluteX = row(operator("|", "модуль"), x, operator("|", "конец модуля"));

  return {
    id,
    a,
    b,
    prompt: formula(givenLimit),
    options,
    correctId,
    steps: [
      {
        lines: [
          formula(row(zero, less, absoluteX, less, fraction(one, number(2 * a)))),
          formula(row(base, greater, fraction(one, two), greater, zero)),
        ],
        reason: "В этой проколотой окрестности нуля модуль слагаемого с икс меньше половины. Поэтому основание положительно, а деление на икс допустимо. Подстановку нуля в дробь здесь заменяет переход к пределу.",
      },
      {
        lines: [
          formula(row(u, equals, ax)),
          formula(row(x, equals, solvedForX)),
          formula(row(x, tendsTo, zero, implies, u, tendsTo, zero)),
          formula(row(x, nonzero, zero, implies, u, nonzero, zero)),
        ],
        reason: "Берём за новую переменную слагаемое с икс в основании. Чтобы выразить икс, делим новую переменную на коэффициент. Положительный коэффициент сохраняет сторону приближения к нулю.",
      },
      {
        lines: [
          formula(row(originalExponent, equals, substitutedExponent)),
          formula(row(substitutedExponent, equals, fraction(row(coefficientA, times, coefficientB), u), equals, simplifiedExponent)),
        ],
        reason: id === "intro"
          ? "Деление на дробь заменяем умножением на обратную дробь. Множитель два переходит в числитель, а новая переменная остаётся в знаменателе. Если потерять множитель, оставить его в знаменателе или умножить на новую переменную, получится другое выражение."
          : "Деление на дробь равносильно умножению на обратную дробь. Поэтому коэффициенты перемножаются, а новая переменная остаётся в знаменателе. Потеря одного множителя или сложение коэффициентов меняет показатель.",
      },
      {
        lines: [
          formula(row(expression, equals, substituted)),
          formula(row(substituted, equals, standardPowered)),
        ],
        reason: "После замены переписываем показатель как произведение единицы, делённой на новую переменную, и постоянного множителя. Положительность основания позволяет вынести этот множитель во внешнюю степень.",
      },
      {
        lines: [formula(row(standardLimit, equals, e))],
        reason: "По второму замечательному пределу стандартное выражение стремится к числу Эйлера при приближении к нулю с обеих сторон.",
      },
      {
        lines: [
          formula(row(givenLimit, equals, limit(u, standardPowered))),
          formula(row(limit(u, standardPowered), equals, poweredLimit)),
          formula(row(poweredLimit, equals, power(e, product))),
        ],
        reason: "Возведение в постоянную целую степень непрерывно, поэтому можно возвести в эту степень значение предела. В показателе у числа Эйлера получается произведение коэффициентов.",
      },
    ],
  };
}

const option = (id, expression) => ({ id, value: formula(expression) });
const exponentialOption = (id, exponent) => option(id, power(e, number(exponent)));
const introSubstitution = row(u, equals, coefficientTimes(two, x));
const introExponent = fraction(one, x);

// Предварительный набор, подготовленный для независимой проверки участником 2.
export const catalog = {
  intro: {
    example: exercise("intro", 2, 1, [
      option("intro.1", fraction(one, u)),
      option("intro.2", fraction(two, u)),
      option("intro.3", fraction(one, coefficientTimes(two, u))),
      option("intro.4", coefficientTimes(two, u)),
    ], "intro.2"),
    repeatPrompt: formula(
      row(introSubstitution, implies, introExponent, equals, operator("?")),
      "У равно два умножить на икс. Чему после этой замены равна дробь с числителем один и знаменателем икс?",
    ),
    hint: {
      text: "Выразите икс через новую переменную из равенства и подставьте результат вместо икс в знаменателе дроби.",
      lines: [formula(introSubstitution), formula(introExponent)],
    },
  },
  pairs: [
    {
      id: "p1",
      guard: exercise("p1.guard", 2, 3, [
        exponentialOption("p1.guard.1", 3),
        exponentialOption("p1.guard.2", 6),
        exponentialOption("p1.guard.3", 2),
        exponentialOption("p1.guard.4", 5),
      ], "p1.guard.2"),
      boss: exercise("p1.boss", 3, 4, [
        exponentialOption("p1.boss.1", 12),
        exponentialOption("p1.boss.2", 7),
        exponentialOption("p1.boss.3", 4),
        exponentialOption("p1.boss.4", 3),
      ], "p1.boss.1"),
    },
    {
      id: "p2",
      guard: exercise("p2.guard", 3, 2, [
        exponentialOption("p2.guard.1", 5),
        exponentialOption("p2.guard.2", 2),
        exponentialOption("p2.guard.3", 3),
        exponentialOption("p2.guard.4", 6),
      ], "p2.guard.4"),
      boss: exercise("p2.boss", 4, 2, [
        exponentialOption("p2.boss.1", 4),
        exponentialOption("p2.boss.2", 2),
        exponentialOption("p2.boss.3", 8),
        exponentialOption("p2.boss.4", 6),
      ], "p2.boss.3"),
    },
  ],
};

function checkRecord(value, path, fields, errors) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    errors.push(`${path}: ожидается объект`);
    return false;
  }
  for (const key of Object.keys(value)) {
    if (!fields.includes(key)) {
      errors.push(`${path}.${key}: неизвестное поле`);
    }
  }
  return true;
}

function checkText(value, path, errors) {
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${path}: ожидается непустая строка`);
  }
}

function checkFormula(value, path, errors) {
  if (checkRecord(value, path, ["mathml", "spoken"], errors)) {
    checkText(value.mathml, `${path}.mathml`, errors);
    checkText(value.spoken, `${path}.spoken`, errors);
  }
}

function checkLines(value, path, errors, minimum) {
  if (!Array.isArray(value) || value.length < minimum) {
    errors.push(`${path}: ${minimum ? "ожидается непустой массив формул" : "ожидается массив формул"}`);
    return;
  }
  for (const [index, line] of value.entries()) {
    checkFormula(line, `${path}[${index}]`, errors);
  }
}

function checkOptions(value, correctId, taskId, path, errors) {
  const ids = new Set();
  const expressions = new Set();
  const prefix = `${taskId}.`;
  let correctCount = 0;

  if (!Array.isArray(value) || value.length < 2) {
    errors.push(`${path}.options: ожидаются как минимум два варианта`);
  }
  if (Array.isArray(value)) {
    for (const [index, option] of value.entries()) {
      const optionPath = `${path}.options[${index}]`;
      if (!checkRecord(option, optionPath, ["id", "value"], errors)) {
        continue;
      }
      if (typeof option.id !== "string" || !option.id.startsWith(prefix) || !/^[1-9][0-9]*$/.test(option.id.slice(prefix.length))) {
        errors.push(`${optionPath}.id: ожидается идентификатор варианта задачи ${taskId}`);
      } else if (ids.has(option.id)) {
        errors.push(`${optionPath}.id: повторяющийся идентификатор`);
      } else {
        ids.add(option.id);
      }
      if (option.id === correctId) {
        correctCount += 1;
      }
      checkFormula(option.value, `${optionPath}.value`, errors);
      if (typeof option.value?.mathml === "string" && option.value.mathml.trim()) {
        const markup = option.value.mathml.trim();
        if (expressions.has(markup)) {
          errors.push(`${optionPath}.value.mathml: повторяющаяся формула варианта`);
        }
        expressions.add(markup);
      }
    }
  }
  if (!ids.has(correctId) || correctCount !== 1) {
    errors.push(`${path}.correctId: должен совпадать с идентификатором ровно одного варианта задачи`);
  }
}

function checkExercise(value, id, path, errors) {
  const fields = ["id", "a", "b", "prompt", "options", "correctId", "steps"];
  if (!checkRecord(value, path, fields, errors)) {
    return;
  }
  if (value.id !== id) {
    errors.push(`${path}.id: ожидается ${id}`);
  }
  for (const name of ["a", "b"]) {
    if (!Number.isInteger(value[name]) || value[name] <= 0) {
      errors.push(`${path}.${name}: ожидается положительное целое число`);
    }
  }
  checkFormula(value.prompt, `${path}.prompt`, errors);
  checkOptions(value.options, value.correctId, id, path, errors);
  if (!Array.isArray(value.steps) || !value.steps.length) {
    errors.push(`${path}.steps: ожидается непустой массив шагов`);
    return;
  }
  for (const [index, step] of value.steps.entries()) {
    const stepPath = `${path}.steps[${index}]`;
    if (checkRecord(step, stepPath, ["lines", "reason"], errors)) {
      checkLines(step.lines, `${stepPath}.lines`, errors, 1);
      checkText(step.reason, `${stepPath}.reason`, errors);
    }
  }
}

function checkIntro(value, errors) {
  if (!checkRecord(value, "intro", ["example", "repeatPrompt", "hint"], errors)) {
    return;
  }
  checkExercise(value.example, "intro", "intro.example", errors);
  checkFormula(value.repeatPrompt, "intro.repeatPrompt", errors);
  if (checkRecord(value.hint, "intro.hint", ["text", "lines"], errors)) {
    checkText(value.hint.text, "intro.hint.text", errors);
    checkLines(value.hint.lines, "intro.hint.lines", errors, 0);
  }
}

function checkPair(value, id, path, errors) {
  if (!checkRecord(value, path, ["id", "guard", "boss"], errors)) {
    return;
  }
  if (value.id !== id) {
    errors.push(`${path}.id: ожидается ${id}`);
  }
  checkExercise(value.guard, `${id}.guard`, `${path}.guard`, errors);
  checkExercise(value.boss, `${id}.boss`, `${path}.boss`, errors);

  const guard = value.guard;
  const boss = value.boss;
  if (Number.isInteger(guard?.a) && Number.isInteger(guard?.b) && guard.a === boss?.a && guard.b === boss?.b) {
    errors.push(`${path}.boss: коэффициенты задачи должны отличаться от задачи стража`);
  }
  const guardMarkup = guard?.prompt?.mathml;
  const bossMarkup = boss?.prompt?.mathml;
  if (typeof guardMarkup === "string" && guardMarkup.trim() && typeof bossMarkup === "string" && guardMarkup.trim() === bossMarkup.trim()) {
    errors.push(`${path}.boss.prompt.mathml: условие повторяет задачу стража`);
  }
}

export function validateCatalog(value) {
  const errors = [];
  try {
    if (!checkRecord(value, "catalog", ["intro", "pairs"], errors)) {
      return errors;
    }
    checkIntro(value.intro, errors);
    if (!Array.isArray(value.pairs)) {
      errors.push("pairs: ожидается массив из двух пар");
      return errors;
    }
    if (value.pairs.length !== 2) {
      errors.push("pairs: ожидается ровно две пары");
    }
    checkPair(value.pairs[0], "p1", "pairs[0]", errors);
    checkPair(value.pairs[1], "p2", "pairs[1]", errors);
  } catch {
    errors.push("catalog: не удалось прочитать поля каталога");
  }
  return errors;
}
