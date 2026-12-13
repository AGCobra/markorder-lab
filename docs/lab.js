"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const CGJ = 0x034f;
  const limit = 64;
  const sequence = byId("sequence");
  const output = byId("output");
  const problem = byId("problem");
  const position = byId("position");
  const insert = byId("insert");
  const remove = byId("remove");
  const state = byId("state");
  const checks = byId("checks");
  const notice = byId("notice");
  const rows = [...output.querySelectorAll("code")];
  const formats = document.querySelectorAll('input[name="mode"]');
  const hex = point => point.toString(16).toUpperCase().padStart(4, "0");
  const label = point => "U+" + hex(point);
  const labels = points => points.map(label).join(" ");
  const pointsOf = text => Array.from(text, char => char.codePointAt(0));

  function parse(text) {
    if (!text.trim()) throw new Error("Enter at least one code point.");
    const tokens = text.trim().split(/\s+/);
    if (tokens.length > limit) throw new Error("Use at most 64 code points.");
    return tokens.map((token, index) => {
      const prefix = "Value " + (index + 1);
      const match = /^(?:U\+)?([0-9a-f]{1,6})$/i.exec(token);
      if (!match) throw new Error(prefix + " needs 1–6 hex digits, as in U+0301.");
      const point = parseInt(match[1], 16);
      if (point > 0x10ffff) throw new Error(prefix + " exceeds U+10FFFF.");
      if (point >= 0xd800 && point <= 0xdfff) {
        throw new Error(prefix + " is a surrogate. Use a single code point such as U+1F600.");
      }
      return point;
    });
  }

  function display(text, mode) {
    if (mode === "text") return text;
    const points = pointsOf(text);
    if (mode === "escapes") {
      return points.map(n => n > 0xffff ? "\\u{" + hex(n) + "}" : "\\u" + hex(n)).join("");
    }
    return labels(points);
  }

  let timer;
  function notify(message) {
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => { notice.textContent = ""; }, 3500);
  }

  // Copy exactly the visible representation. Manual selection works on file:// too.
  function addCopy(code, description) {
    const button = byId("copy-template").content.firstElementChild.cloneNode(true);
    button.title = "Copy " + description;
    button.setAttribute("aria-label", button.title);
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        notify("Copied " + description + ".");
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify("Clipboard unavailable. Copy the selected result manually.");
      }
    });
    code.after(button);
  }

  // Enhance the original selectable rows without changing their text.
  function highlight(code) {
    const ink = {
      "U+0301": "acute", "U+00E1": "acute",
      "U+0323": "below", "U+1EA1": "below", "U+034F": "cgj"
    };
    const tokens = code.textContent.split(" ");
    code.replaceChildren();
    for (const point of tokens) {
      if (code.childNodes.length) code.append(" ");
      const span = document.createElement("span");
      span.className = ink[point] || "";
      span.textContent = point;
      code.append(span);
    }
  }

  function checkVectors() {
    const failed = [];
    let count = 0;
    for (const article of document.querySelectorAll("#vectors article")) {
      const name = article.querySelector("h3").textContent.trim();
      const codes = [...article.querySelectorAll("dd code")];
      const source = codes[0].textContent;
      const input = String.fromCodePoint(...parse(source));
      for (const code of codes) {
        const form = code.closest("div").querySelector("dt").textContent;
        if (form !== "Input") {
          count++;
          if (display(input.normalize(form), "points") !== code.textContent) {
            failed.push(name + " " + form);
          }
        }
        highlight(code);
        addCopy(code, name + " · " + form + " code points");
      }
      article.querySelector(".load").addEventListener("click", () => {
        loadExample(source);
        byId("workbench").scrollIntoView({ block: "start" });
        sequence.focus({ preventScroll: true });
      });
    }
    checks.className = failed.length ? "warning" : "ok";
    checks.textContent = failed.length
      ? "Browser mismatch in " + failed.join(", ")
      : count + " of " + count + " browser checks passed";
  }

  let points = [];
  function fillPositions(selected) {
    position.replaceChildren(new Option("At the start", "0"));
    points.forEach((point, i) => {
      position.add(new Option("After " + (i + 1) + " · " + label(point), String(i + 1)));
    });
    position.value = String(Math.min(selected, points.length));
  }

  function renderResults() {
    if (!points.length) return;
    const input = String.fromCodePoint(...points);
    const values = [input, input.normalize("NFD"), input.normalize("NFC")];
    const mode = document.querySelector('input[name="mode"]:checked').value;
    output.classList.toggle("raw", mode === "text");
    rows.forEach((code, i) => {
      const value = values[i];
      if (mode !== "escapes") {
        code.textContent = display(value, mode);
        return;
      }
      // Let narrow screens break only between adjacent escape sequences.
      code.replaceChildren();
      for (const char of value) {
        if (code.childNodes.length) code.append(document.createElement("wbr"));
        code.append(display(char, mode));
      }
    });
    const count = points.filter(point => point === CGJ).length;
    const same = values[1] === input && values[2] === input;
    state.textContent = mode === "text"
      ? "CGJ and some other characters are invisible. Check code points for exact values."
      : count + (count === 1 ? " CGJ" : " CGJs") + " in the input. " +
        (same ? "Both forms match the input."
          : values[1] === input ? "Only NFC changes the input."
          : values[2] === input ? "Only NFD changes the input."
          : "Both forms change the input.");
    output.hidden = false;
  }

  function refresh(selected = Number(position.value)) {
    try {
      points = parse(sequence.value);
    } catch (error) {
      points = [];
      sequence.setAttribute("aria-invalid", "true");
      problem.textContent = error.message;
      output.hidden = true;
      rows.forEach(code => { code.textContent = ""; });
      state.textContent = "Results appear when the input is valid.";
      position.replaceChildren();
      position.disabled = insert.disabled = remove.disabled = true;
      return;
    }
    sequence.removeAttribute("aria-invalid");
    problem.textContent = "";
    fillPositions(selected);
    insert.disabled = position.disabled = points.length === limit;
    remove.disabled = !points.includes(CGJ);
    renderResults();
  }

  function loadExample(value) {
    sequence.value = value;
    formats[0].checked = true;
    refresh(2);
  }

  insert.addEventListener("click", () => {
    const index = Number(position.value);
    points.splice(index, 0, CGJ);
    sequence.value = labels(points);
    refresh(index + 1);
    notify("Inserted U+034F at position " + (index + 1) + ".");
  });
  remove.addEventListener("click", () => {
    const first = points.indexOf(CGJ);
    sequence.value = labels(points.filter(n => n !== CGJ));
    refresh(first);
    if (!points.length) sequence.focus();
    notify("Removed all U+034F code points.");
  });
  byId("reset").addEventListener("click", () => {
    loadExample(sequence.defaultValue);
    notify("Restored the example without CGJ.");
  });
  sequence.addEventListener("input", () => refresh(position.options.length ? Number(position.value) : 2));
  formats.forEach(radio => radio.addEventListener("change", renderResults));

  if (typeof String.prototype.normalize !== "function") {
    checks.textContent = "This browser lacks Unicode normalization. Use the Python check below.";
    return;
  }
  checkVectors();
  rows.forEach(code => addCopy(code, code.closest("div").querySelector("dt").textContent + " result"));
  refresh(2);
  document.querySelectorAll(".interactive").forEach(element => { element.hidden = false; });
})();
