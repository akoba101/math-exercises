import { element, selected, setupWorksheet, span } from "./practice.js";

const answer = element("answer");
const check = element("check");
const show = element("show");
const next = element("next");
const equation = element("equation");
const feedback = element("feedback");
const operations = element("operations");
let current;
let generation = 0;

function operationParams() {
  const params = new URLSearchParams();
  for (const operation of selected("operations")) {
    params.append("op", operation);
  }
  return params;
}

function renderEquation(exercise) {
  if (exercise.divisor === null) {
    equation.textContent = exercise.equation;
    return;
  }
  const group = span("", "fraction-group");
  const fraction = span("", "fraction");
  fraction.append(span("x"), span(exercise.divisor));
  if (exercise.grouped) group.append(span("(", "parenthesis"));
  group.append(fraction);
  if (exercise.grouped) group.append(span(")", "parenthesis"));
  equation.replaceChildren(group, span(exercise.tail, "equation-tail"));
}

async function newEquation() {
  const request = ++generation;
  current = null;
  check.disabled = show.disabled = next.disabled = true;
  answer.value = feedback.textContent = "";
  equation.textContent = "Loading equation…";
  try {
    const response = await fetch("/algebra/exercise?" + operationParams());
    if (!response.ok) throw new Error();
    const exercise = await response.json();
    if (request !== generation) return;
    current = exercise;
    renderEquation(current);
    check.disabled = show.disabled = false;
  } catch {
    if (request !== generation) return;
    equation.textContent = "Could not load an equation.";
    feedback.textContent = "Select New equation to try again.";
  } finally {
    if (request === generation) next.disabled = false;
  }
}

element("practice").addEventListener("submit", event => {
  event.preventDefault();
  if (!current) return;
  const value = answer.value.trim();
  if (!/^\+?\d+$/.test(value)) {
    feedback.textContent = "Enter a whole number, such as 0 or 5.";
    return;
  }
  const correct = BigInt(value) === BigInt(current.answer);
  feedback.textContent = correct
    ? "Correct! x = " + current.answer
    : "Try again.";
});
show.addEventListener("click", () => {
  feedback.textContent = "x = " + current.answer;
});
next.addEventListener("click", newEquation);
operations.addEventListener("change", event => {
  if (!operations.querySelector("input:checked")) {
    event.target.checked = true;
    feedback.textContent = "Keep at least one operation selected.";
    return;
  }
  newEquation();
});
setupWorksheet(operationParams);
newEquation();
