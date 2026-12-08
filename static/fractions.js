import { element, selected, setupWorksheet, span } from "./practice.js";

const count = element("count");
const maxDenominator = element("max-denominator");
const answer = element("answer");
const check = element("check");
const show = element("show");
const feedback = element("feedback");
const problem = element("problem");
const operationNames = {"+": "plus", "−": "minus", "×": "times", "÷": "divided by"};
let current;
let generation = 0;

function showProblem({terms, operators, groups}) {
  const starts = Array(terms.length).fill(0);
  const ends = Array(terms.length).fill(0);
  for (const [first, last] of groups) {
    starts[first]++;
    ends[last]++;
  }
  const spoken = terms.map(([numerator, denominator, whole], index) => {
    const term = span("", "term");
    if (index) term.append(span(operators[index - 1]));
    const operand = span("", "operand");
    const openingCount = starts[index];
    const negative = (whole ?? numerator) < 0;
    if (openingCount) operand.append(span("(".repeat(openingCount), "parenthesis"));
    if (negative) operand.append(span("−"));
    if (whole !== undefined) operand.append(span(Math.abs(whole)));
    const fraction = span("", "fraction");
    fraction.append(span(Math.abs(numerator)), span(denominator));
    operand.append(fraction);
    if (ends[index]) operand.append(span(")".repeat(ends[index]), "parenthesis"));
    term.append(operand);
    problem.append(term);
    const spokenOperand = (negative ? "negative " : "") +
      (whole === undefined ? "" : Math.abs(whole) + " and ") +
      Math.abs(numerator) + " over " + denominator;
    return "open parenthesis ".repeat(openingCount) + spokenOperand +
      " close parenthesis".repeat(ends[index]);
  });
  problem.setAttribute("aria-label", spoken.map((term, index) =>
    index ? operationNames[operators[index - 1]] + " " + term : term
  ).join(" "));
}

function exerciseSettings(types, operations) {
  const params = new URLSearchParams({count: count.value});
  const limit = maxDenominator.value.trim();
  if (limit) params.set("max_denominator", limit);
  types.forEach(type => params.append("type", type));
  operations.forEach(operation => params.append("op", operation));
  return params;
}

function answerForms(reduced) {
  const [numeratorText, denominatorText = "1"] = reduced.split("/");
  const numerator = BigInt(numeratorText);
  const denominator = BigInt(denominatorText);
  const magnitude = numerator < 0n ? -numerator : numerator;
  const whole = magnitude / denominator;
  const remainder = magnitude % denominator;
  const mixed = whole && remainder
    ? (numerator < 0n ? "-" : "") + whole + " " + remainder + "/" + denominator
    : reduced;
  return "Reduced fraction: " + reduced + "\nMixed form: " + mixed;
}

async function newExercise() {
  const request = ++generation;
  current = null;
  check.disabled = true;
  show.disabled = true;
  problem.replaceChildren();
  problem.setAttribute("aria-label", "No exercise");
  answer.value = "";
  const types = selected("types");
  const operations = selected("operations");
  if (!types.length || !operations.length) {
    feedback.textContent = "Select at least one fraction type and one operation.";
    return;
  }
  feedback.textContent = "Loading exercise…";
  const params = exerciseSettings(types, operations);
  try {
    const response = await fetch("/exercise?" + params);
    const exercise = await response.json();
    if (request !== generation) return;
    if (!response.ok) {
      feedback.textContent = exercise.error || "Could not load an exercise. Try again.";
      return;
    }
    current = exercise;
    showProblem(exercise);
    feedback.textContent = "";
    check.disabled = false;
    show.disabled = false;
  } catch {
    if (request === generation) feedback.textContent = "Could not load an exercise. Try again.";
  }
}

element("practice").addEventListener("submit", async event => {
  event.preventDefault();
  const exercise = current;
  if (!exercise || check.disabled) return;
  check.disabled = true;
  try {
    const response = await fetch("/check", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({answer: answer.value, expected: exercise.answer})
    });
    const result = await response.json();
    if (current !== exercise || show.disabled) return;
    feedback.textContent = result.error || (result.correct
      ? "Correct!\n" + answerForms(result.simplified)
      : "Try again.");
  } catch {
    if (current === exercise && !show.disabled) feedback.textContent = "Could not check your answer. Try again.";
  } finally {
    if (current === exercise && !show.disabled) check.disabled = false;
  }
});

show.addEventListener("click", () => {
  feedback.textContent = answerForms(current.answer);
  show.disabled = true;
  check.disabled = true;
});
for (const group of ["types", "operations"]) {
  element(group).addEventListener("change", event => {
    if (!selected(group).length) {
      event.target.checked = true;
      feedback.textContent = group === "types"
        ? "Keep at least one fraction type selected."
        : "Keep at least one operation selected.";
      return;
    }
    newExercise();
  });
}
count.addEventListener("change", newExercise);
maxDenominator.addEventListener("change", newExercise);
element("next").addEventListener("click", newExercise);
setupWorksheet(() => exerciseSettings(selected("types"), selected("operations")));
window.addEventListener("pageshow", () => {
  for (const checkbox of document.querySelectorAll("#types input, #operations input")) {
    checkbox.checked = true;
  }
  count.value = "2";
  maxDenominator.value = "";
  element("worksheet-count").value = "12";
  newExercise();
});
