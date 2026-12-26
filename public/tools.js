// Each tool mounts inside its resource page. No data leaves the browser.
const tools = {
  prioritizer(root) {
    const dimensions = [
      ["Impact", "Small convenience", "Major business outcome"],
      ["Feasibility", "Unknown approach", "Proven approach"],
      ["Readiness", "Missing inputs or owner", "Team and data ready"]
    ];
    const cases = read("cases", []);
    const score = item => (item.impact * 0.5 + item.feasibility * 0.3 + item.readiness * 0.2).toFixed(1);
    root.innerHTML = `<h2>Compare pilots</h2>
      <p>Rate each dimension from 1 to 5. The score weights impact at 50%, feasibility at 30%, and readiness at 20%. Review risks separately before choosing a pilot.</p>
      <form id="new-case">
        <label>Use case<input name="project" maxlength="80" required pattern=".*\\S.*" placeholder="e.g. Draft service replies"></label>
        <div class="fields">
          ${dimensions.map(([label, low, high]) => `<label>${label}
            <select name="${label.toLowerCase()}">${[1,2,3,4,5].map(n=>`<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select>
            <small>1 = ${low}<br>5 = ${high}</small></label>`).join("")}
        </div>
        <div class="actions"><button class="button" type="submit">Add use case</button><button id="cancel-edit" class="button secondary" type="button" hidden>Cancel</button></div>
      </form>
      <div class="tool-output">
        <div class="section-title"><h3>Ranked use cases</h3><button class="link" id="csv">${icon("download")} Export CSV</button></div>
        <div id="ranking" aria-live="polite"></div>
      </div>
      <p class="hint">This list is saved in your browser. You can remove individual entries at any time.</p>`;
    const form = $("#new-case");
    let editing = -1;
    function reset() {
      editing = -1;
      form.reset();
      form.querySelector("[type=submit]").textContent = "Add use case";
      $("#cancel-edit").hidden = true;
    }
    function update() {
      cases.sort((a, b) => score(b) - score(a));
      $("#csv").hidden = !cases.length;
      $("#ranking").innerHTML = cases.map((c, i) => `
        <div class="rank">
          <span class="tile">${score(c)}</span>
          <div><strong>${escapeHTML(c.project)}</strong><small>Impact ${c.impact} · Feasibility ${c.feasibility} · Readiness ${c.readiness}</small></div>
          <button class="link" data-edit="${i}">Edit</button>
          <button class="icon-btn" data-remove="${i}" aria-label="Remove ${escapeHTML(c.project)}">${icon("close")}</button>
        </div>`).join("") || "<p>Add a use case to see its score here.</p>";
    }
    $("#cancel-edit").onclick = reset;
    form.onsubmit = e => {
      e.preventDefault();
      const item = Object.fromEntries(new FormData(form));
      item.project = item.project.trim();
      if (editing === -1) cases.push(item);
      else cases[editing] = item;
      reset();
      update();
      storeLocal("cases", cases);
      form.elements.project.focus({preventScroll: true});
    };
    $("#ranking").onclick = e => {
      const action = e.target.closest("button");
      if (!action) return;
      if (action.hasAttribute("data-edit")) {
        editing = Number(action.dataset.edit);
        for (const [key, value] of Object.entries(cases[editing])) form.elements[key].value = value;
        form.querySelector("[type=submit]").textContent = "Update use case";
        $("#cancel-edit").hidden = false;
        form.elements.project.focus();
      } else {
        const index = Number(action.dataset.remove);
        cases.splice(index, 1);
        if (editing === index) reset();
        else if (editing > index) editing--;
        update();
        storeLocal("cases", cases);
      }
    };
    $("#csv").onclick = () => {
      // Treat project names as text even when opened in spreadsheet software.
      const quote = text => '"' + text.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
      const lines = cases.map(item => [quote(item.project), item.impact, item.feasibility, item.readiness, score(item)].join(","));
      download("caio-priorities.csv", "\ufeffUse case,Impact,Feasibility,Readiness,Score\r\n" + lines.join("\r\n"), "text/csv");
    };
    update();
  },

  readiness(root) {
    const checks = [
      ["The business owner can decide whether to continue.", "Ask your sponsor to name one decision maker and agree on a review date."],
      ["We have a baseline and a success threshold.", "Measure the current process and choose a minimum improvement and quality floor."],
      ["The team has approved inputs and a defined scope.", "Confirm the permitted data, users, and actions with the appropriate owners."],
      ["Reviewers have tried representative and difficult cases.", "Collect examples of common tasks and high-consequence failures. Have reviewers score both."],
      ["A person can intervene before a consequential action.", "Assign a reviewer with the authority to decline or correct the proposed action."],
      ["We have practiced pausing and reverting the workflow.", "Walk through the fallback with the person who will be on call."],
      ["Users know where to get help and report issues.", "Give the pilot team a contact and agree on a response process."],
      ["We have a cost limit and a stopping rule.", "Set a budget cap, identify unacceptable outcomes, and decide who will stop the pilot."]
    ];
    let selected = new Set(read("readiness", []));
    root.innerHTML = `<h2>What is in place?</h2><p>Check an item only when you can point to the evidence. This list helps prepare a review. Your organization decides whether to approve the pilot.</p>
      <div id="checks">${checks.map(([label],i) => `<label><input type="checkbox" value="${i}" ${selected.has(i) ? "checked" : ""}>${label}</label>`).join("")}</div>
      <div class="tool-output">
        <div class="section-title"><h3 id="progress-text"></h3><button class="link" id="reset">Clear checks</button></div>
        <progress max="${checks.length}" aria-labelledby="progress-text"></progress>
        <p id="advice" aria-live="polite"></p>
      </div>
      <button class="button secondary" id="report">${icon("download")} Download review</button>
      <p class="hint">Your checks are saved in this browser.</p>`;
    function update() {
      $("progress").value = selected.size;
      $("#progress-text").textContent = selected.size + " of " + checks.length + " in place";
      const next = checks.find((_, i) => !selected.has(i));
      $("#advice").textContent = next ? next[1] : "Bring your evidence to the named decision maker and record the decision and review date.";
    }
    $("#checks").onchange = () => {
      selected = new Set([...document.querySelectorAll("#checks :checked")].map(el => Number(el.value)));
      update();
      storeLocal("readiness", [...selected]);
    };
    $("#reset").onclick = () => {
      document.querySelectorAll("#checks input").forEach(el => el.checked = false);
      $("#checks").onchange();
    };
    $("#report").onclick = () => {
      const lines = checks.map(([label, advice], i) => selected.has(i) ? "[x] " + label : "[ ] " + label + "\n    " + advice);
      download("ai-readiness.txt", "AI pilot readiness check\n" + $("#progress-text").textContent + "\n\n" + lines.join("\n\n"));
    };
    update();
  },

  value(root) {
    const inputs = [
      ["Monthly task volume", 1200, 1],
      ["Adoption (%)", 60, 0.1, 100],
      ["Net minutes saved per task", 8, 0.1],
      ["Cost per hour ($)", 55, 0.01],
      ["Monthly running cost ($)", 1500, 0.01],
      ["One-time setup cost ($)", 6000, 0.01]
    ];
    const currency = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", maximumFractionDigits:2});
    root.innerHTML = `<h2>Model a month of work</h2>
      <p>Replace the sample numbers with your own estimates in US dollars. Include the time spent checking and correcting AI output when estimating net minutes saved.</p>
      <div class="fields">${inputs.map(([label, initial, step, max]) => `<label>${label}<input type="number" required min="0" max="${max ?? 1e9}" step="${step}" value="${initial}"></label>`).join("")}</div>
      <div id="estimate" class="tool-output" aria-live="polite"></div>
      <p class="hint">Hours freed = volume × adoption rate × net minutes saved ÷ 60. Monthly net value = hours freed × hourly cost − monthly running cost. Break-even divides setup cost by positive monthly net value. Capacity has value only if the team can use it. This estimate does not establish cash savings.</p>
      <button id="sample" class="button secondary">Restore sample values</button>`;
    const fields = [...root.querySelectorAll("input")];
    function update() {
      if (!fields.every(field => field.validity.valid)) {
        $("#estimate").textContent = "Enter a valid number in every field. Adoption must be between 0 and 100%.";
        return;
      }
      const [volume, adoption, minutes, hourly, monthly, setup] = fields.map(field => field.valueAsNumber);
      const hours = volume * adoption / 100 * minutes / 60;
      const net = hours * hourly - monthly;
      const payback = net <= 0 ? "No positive net value" : setup === 0 ? "Immediate" : Math.ceil(setup / net) + (setup <= net ? " month" : " months");
      $("#estimate").innerHTML = `<dl>
        <div><dt>Hours freed / month</dt><dd>${hours.toLocaleString("en-US", {maximumFractionDigits:1})}</dd></div>
        <div><dt>Monthly net value</dt><dd>${currency.format(net)}</dd></div>
        <div><dt>Break-even</dt><dd>${payback}</dd></div></dl>`;
    }
    root.addEventListener("input", update);
    $("#sample").onclick = () => {
      fields.forEach((field, i) => field.value = inputs[i][1]);
      update();
    };
    update();
  }
};
