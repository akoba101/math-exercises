export const element = id => document.getElementById(id);

export function selected(group) {
  return Array.from(element(group).querySelectorAll("input:checked"), input => input.value);
}

export function span(content, className = "") {
  const node = document.createElement("span");
  node.className = className;
  node.textContent = content;
  return node;
}

export function setupWorksheet(settings) {
  const form = element("worksheet");
  const button = form.querySelector('button[type="submit"]');
  const status = element("worksheet-status");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    button.disabled = true;
    status.textContent = "Generating worksheet…";
    try {
      const params = settings();
      params.set("questions", element("worksheet-count").value);
      const response = await fetch(form.action + "?" + params);
      if (!response.ok) throw new Error((await response.json()).error);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = form.dataset.filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "Worksheet ready.";
    } catch (error) {
      status.textContent = error.message || "Could not download the worksheet.";
    } finally {
      button.disabled = false;
    }
  });
}
