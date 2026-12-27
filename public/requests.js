// Files and local previews use this tab only. A hosted production site must
// explicitly report live mode before the browser will send a submission.
async function networkMode() {
  if (location.protocol === "file:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname)) return "preview";
  const response = await fetch("/api/network", {cache:"no-store"});
  if (!response.ok) throw new Error();
  return (await response.json()).mode;
}

function previewRequest({action, data, id, before, status, offset, filter, kind}) {
  const key = "caio:preview-requests";
  const rows = JSON.parse(sessionStorage.getItem(key) || "[]");
  const save = () => sessionStorage.setItem(key, JSON.stringify(rows));
  if (action === "submit") {
    if (rows.some(row => row.kind === data.kind && row.email === data.email)) {
      throw new Error("Already submitted for this email. Check My requests.");
    }
    const id = crypto.randomUUID();
    rows.unshift({...data, id, status:"pending", created_at:new Date().toISOString()});
    save();
    return {id};
  }
  if (action === "list") {
    const matches = rows.filter(row => (!filter || row.status === filter) &&
      (!kind || (kind === "membership") === (row.kind === "membership")));
    return {rows: matches.slice(offset, offset + 20), more: matches.length > offset + 20};
  }
  const row = rows.find(row => row.id === id);
  if (!row) throw new Error("No request found. Check your code.");
  if (action === "decide") {
    if (row.status !== before) throw new Error("The request changed. Refresh the queue.");
    row.status = status;
    save();
  }
  return row;
}

async function sendRequest(mode, body, key) {
  if (mode === "preview") return previewRequest(body);
  if (mode !== "live") throw new Error("Requests are unavailable.");
  const headers = {"Content-Type":"application/json"};
  if (key) headers.Authorization = "Bearer " + key;
  let response, result;
  try {
    response = await fetch("/api/network", {method:"POST", headers, body:JSON.stringify(body), redirect:"error", signal:AbortSignal.timeout(15000)});
    result = await response.json();
  } catch {
    throw new Error("Couldn’t reach the network. Check your connection and try again.");
  }
  if (!response.ok) throw new Error(result.error || "Please try again later.");
  return result;
}

async function requestsPage(page, section, eventId) {
  const titles = {apply:"Founding membership", register:"Roundtable registration", status:"My requests", review:"Organizer review"};
  document.title = titles[section] + " — CAIO Hub";
  page.innerHTML = '<p role="status">Loading…</p>';
  let mode;
  try { mode = await networkMode(); } catch { mode = "closed"; }
  if (!page.isConnected) return;
  if (!["live","preview"].includes(mode)) {
    page.innerHTML = `<div class="collection">${showTitle(titles[section], "Requests are temporarily unavailable. Please check back later.")}
      <a class="link" href="#network">${icon("back")} Network overview</a></div>`;
    return;
  }
  page.innerHTML = `<div class="request-wrap">
    ${mode === "preview" ? `<div class="preview-note"><span><strong>Preview mode</strong> · Use sample details. Requests stay in this tab. No email is sent.</span>
      ${section === "review" ? '<button class="link" id="clear-preview">Clear sample data</button>' : '<a class="link" href="#network/review">Open review queue</a>'}</div>` : ""}
    <div id="request-content"></div>
  </div>`;
  const root = page.querySelector("#request-content");
  if (section === "review") organizerView(root, mode);
  else if (section === "status") receiptView(root, mode);
  else if (section === "register" && !openRoundtable(eventId)) {
    root.innerHTML = '<p>Registration is unavailable for this event.</p><a class="link" href="#network/roundtables">See all roundtables</a>';
  } else requestForm(root, mode, section === "register" ? openRoundtable(eventId) : null);
}

function requestForm(root, mode, event) {
  const preview = mode === "preview";
  const kind = event?.id || "membership";
  const cta = event ? "Request a seat" : "Submit application";
  const prep = event?.id === "coe" ? externalLink(centerOfExcellence.url, centerOfExcellence.title, "link") :
    event ? `<a class="link" href="#resource/${event.guide}">${byId(event.guide).title} ${icon("right")}</a>` : "";
  root.innerHTML = `<div class="request-layout">
    <div class="request-intro">
      <div class="kicker">${event ? "Executive roundtable" : "CAIO Network"}</div>
      <h1>${requestTitle(kind)}</h1>
      ${event ? `<div class="event-date">${icon("calendar")} ${eventTime(event)}</div>
        <p>Online · 60 minutes · Small group</p><h2>On the agenda</h2>
        <ol>${event.agenda.map(step=>`<li>${step}</li>`).join("")}</ol>
        <h2>Before the session</h2>${prep}` :
        `<p>Join a group of peers who can help you work through decisions about AI. Membership is free.</p>
        <h2>What happens next?</h2><ol>
          <li>An organizer reviews your experience and interests.</li>
          <li>Check your decision in <a href="#network/status">My requests</a>.</li>
          <li>Once approved, look for a personal introduction by email.</li>
        </ol>`}
    </div>
    <form id="request-form" class="network-form">
      <div class="form-title"><h2>${event ? "Request a seat" : "Your application"}</h2>
        ${preview ? '<button class="link" type="button" id="sample-details">Fill example</button>' : ""}</div>
      <div class="input-pair">
        <label>Full name<input name="name" autocomplete="name" required maxlength="100"></label>
        <label>Work email<input type="email" name="email" autocomplete="email" required maxlength="254"></label>
        <label>Job title<input name="role" autocomplete="organization-title" required maxlength="100"></label>
        <label>Organization<input name="company" autocomplete="organization" required maxlength="120"></label>
      </div>
      ${event ? `<label>Your time zone<input name="zone" maxlength="80" required value="${escapeHTML(Intl.DateTimeFormat().resolvedOptions().timeZone || "")}"></label>` :
        `<label>Preferred group<select name="circle" required><option value="">Choose a group</option>${circles.map(([name])=>`<option>${name}</option>`).join("")}</select></label>
        <p id="group-hint" aria-live="polite"></p>`}
      <label>${event ? "Question for the group (optional)" : "What decision would you like help with?"}
        <textarea name="note" rows="3" maxlength="600" ${event ? "" : "required"} placeholder="Leave out confidential details."></textarea>
      </label>
      <label hidden>Website<input tabindex="-1" autocomplete="off" name="website"></label>
      <label class="consent"><input name="consent" type="checkbox" value="yes" required>
        <span>${preview ? "I understand this is a test in this tab only." : "I agree that CAIO Hub organizers may store these details to review my request and contact me by email."}</span></label>
      <p role="alert"></p>
      <button type="submit" class="button">${cta} ${icon("right")}</button>
    </form>
  </div>`;
  const form = root.querySelector("form");
  const fields = form.elements;
  const alert = form.querySelector("[role=alert]");
  if (!event) fields.circle.onchange = () => {
    root.querySelector("#group-hint").textContent = circles.find(([title]) => title === fields.circle.value)?.[1] || "";
  };
  if (preview) root.querySelector("#sample-details").onclick = () => {
    fields.name.value = "Alex Rivera";
    fields.email.value = "alex@example.org";
    fields.role.value = "Director of AI";
    fields.company.value = "Example Group";
    fields.note.value = "Which decisions about new pilots should our central AI team own?";
    if (!event) {
      fields.circle.value = circles[1][0];
      fields.circle.onchange();
    }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const button = form.querySelector("[type=submit]");
    if (button.disabled) return;
    button.disabled = true;
    alert.textContent = "";
    try {
      const data = validateRequest({...Object.fromEntries(new FormData(form)), kind});
      const {id} = await sendRequest(mode, {action:"submit", data:{...data, consent:"yes"}});
      if (!preview) storeLocal("receipts", [id, ...read("receipts", [])]);
      if (!root.isConnected) return;
      root.innerHTML = `<section class="collection request-confirm" tabindex="-1">
        <span class="tile">${icon("check")}</span>
        ${showTitle(preview ? "Test request saved" : event ? "Seat requested" : "Application received",
          preview ? "Open the review queue in this tab to try approving or declining your request." :
          event ? "Your seat is pending review. Once confirmed, the organizer will follow up with meeting details." :
          "Your application is pending review. Check My requests for the organizer’s decision.")}
        <p>Keep this code private. Use it to look up your request${preview ? " in this tab" : " on another device"}.</p>
        <code>${escapeHTML(id)}</code>
        <div class="actions"><a class="button" href="${preview ? "#network/review" : "#network/status"}">${preview ? "Review test request" : "My requests"} ${icon("right")}</a>
          <a class="button secondary" href="${preview ? "#network/status" : "#network"}">${preview ? "My requests" : "Network overview"}</a></div>
      </section>`;
      root.firstElementChild.focus();
      window.scrollTo(0, 0);
    } catch (err) {
      alert.textContent = err.message;
      button.disabled = false;
    }
  };
}

const statusLabel = {pending:"Pending review", approved:"Approved", declined:"Declined"};
function statusBadge(status) {
  return `<span class="decision ${status}">${statusLabel[status]}</span>`;
}

function receiptView(root, mode) {
  const preview = mode === "preview";
  const codes = preview ? JSON.parse(sessionStorage.getItem("caio:preview-requests") || "[]").map(row=>row.id) : [...read("receipts", [])];
  root.innerHTML = `<div class="collection">
    ${showTitle("My requests", preview ? "Review the test requests you’ve made in this tab." : "Check a request saved in this browser or enter your private code.")}
    <div class="form-title"><h2>Recent requests</h2><button class="link" id="refresh-status">Refresh</button></div>
    <div id="receipts" aria-live="polite"></div>
    <form class="lookup network-form"><label>Private request code<input required autocomplete="off" name="code" maxlength="36"></label>
      <button class="button" type="submit">Check status</button>
      <p role="alert"></p>
    </form>
  </div>`;
  const form = root.querySelector("form");
  const results = root.querySelector("#receipts");
  const alert = form.querySelector("[role=alert]");
  const check = async id => {
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) throw new Error("Enter a valid request code.");
    return sendRequest(mode, {action:"status", id});
  };
  function refresh() {
    results.innerHTML = codes.length ? "" :
      '<p>No requests here yet. <a href="#network/apply" class="link">Apply to join</a> or <a class="link" href="#network/roundtables">browse roundtables</a>.</p>';
    for (const id of codes) {
      const item = document.createElement("article");
      item.className = "receipt";
      results.append(item);
      item.textContent = "Checking…";
      check(id).then(row => {
        item.innerHTML = `<div><h3>${requestTitle(row.kind)}</h3><small>${new Date(row.created_at).toLocaleDateString()}</small>
          <details><summary>Private code</summary><code>${escapeHTML(id)}</code></details></div>${statusBadge(row.status)}`;
      }).catch(err => {item.textContent = err.message;}).finally(()=>{
        if (preview) return;
        const forget = document.createElement("button");
        forget.className = "link";
        forget.textContent = "Forget code";
        forget.onclick = () => {
          codes.splice(codes.indexOf(id), 1);
          storeLocal("receipts", codes);
          refresh();
        };
        item.append(forget);
      });
    }
  }
  root.querySelector("#refresh-status").onclick = refresh;
  form.onsubmit = async event => {
    event.preventDefault();
    alert.textContent = "";
    const id = form.elements.code.value.trim().toLowerCase();
    try {
      await check(id);
      if (!codes.includes(id)) {
        codes.unshift(id);
        if (!preview) storeLocal("receipts", codes);
      }
      form.reset();
      refresh();
      results.scrollIntoView({block:"center"});
    } catch (err) {alert.textContent = err.message;}
  };
  refresh();
}

function organizerView(root, mode) {
  const preview = mode === "preview";
  let key = "", offset = 0;
  root.innerHTML = `<div class="collection">
    ${showTitle("Organizer review", "Review founding members and roundtable registrations. Decisions appear in My requests. Follow up by email separately.")}
    <form class="lookup network-form" id="unlock" ${preview ? "hidden" : ""}>
      <label>Organizer key<input type="password" name="key" required autocomplete="off"></label>
      <button type="submit" class="button">Open queue</button>
    </form>
    <p role="alert"></p>
    <div id="queue" hidden>
      <div class="queue-filters actions">
        <select aria-label="Request type"><option value="">All requests</option><option value="membership">Membership</option><option value="events">Roundtables</option></select>
        <select aria-label="Decision"><option value="">All decisions</option>${Object.entries(statusLabel).map(([value, name])=>`<option value="${value}">${name}</option>`).join("")}</select>
        <button class="link" id="reload">Refresh</button>
        ${preview ? "" : '<button class="link" id="lock">Lock queue</button>'}
      </div>
      <div id="queue-rows" aria-live="polite"></div>
      <div class="actions"><button class="link" id="previous">Previous</button><button class="link" id="next">Next</button></div>
    </div>
  </div>`;
  const unlock = root.querySelector("form");
  const queue = root.querySelector("#queue");
  const alert = root.querySelector("[role=alert]");
  const list = queue.querySelector("#queue-rows");
  const [type, state] = queue.querySelectorAll("select");
  const previous = queue.querySelector("#previous");
  const next = queue.querySelector("#next");
  let generation = 0;
  async function update() {
    const request = ++generation;
    alert.textContent = "";
    list.textContent = "Loading…";
    try {
      const {rows, more} = await sendRequest(mode, {action:"list", offset, kind:type.value, filter:state.value}, key);
      if (request !== generation || !root.isConnected) return;
      if (!rows.length && offset) {offset -= 20; return update();}
      unlock.hidden = true;
      queue.hidden = false;
      previous.hidden = offset === 0;
      next.hidden = !more;
      list.innerHTML = rows.length ? "" : `<p class="network-note">No matching requests. ${preview ? '<a class="link" href="#network/apply">Try an application</a>' : ""}</p>`;
      for (const row of rows) {
        const article = document.createElement("article");
        article.className = "review-entry";
        const title = requestTitle(row.kind);
        const subject = encodeURIComponent("CAIO Network · " + title + " · " + statusLabel[row.status]);
        const recipient = encodeURIComponent(row.email).replace("%40","@");
        article.innerHTML = `<div class="form-title"><div class="kicker">${title} · ${new Date(row.created_at).toLocaleDateString()}</div>${statusBadge(row.status)}</div>
          <h3>${escapeHTML(row.name)}</h3>
          <p>${[row.role,row.company,row.circle || row.zone,row.email].map(escapeHTML).join(" · ")}</p>
          ${row.note ? `<p class="response">${escapeHTML(row.note)}</p>` : ""}
          <div class="actions">
            ${["approved","declined","pending"].filter(s => s !== row.status && (row.status === "pending" || s === "pending")).map(s=>
              `<button class="button ${s === "approved" ? "" : "secondary"}" data-decision="${s}">${({approved:"Approve",declined:"Decline",pending:"Reopen"})[s]}</button>`).join("")}
            ${!preview && row.status !== "pending" ? `<a class="link" href="mailto:${recipient}?subject=${subject}">Draft email ${icon("diagonal")}</a>` : ""}
          </div><p role="alert"></p>`;
        article.onclick = async event => {
          const status = event.target.dataset.decision;
          if (!status) return;
          const buttons = article.querySelectorAll("button");
          buttons.forEach(button=>button.disabled = true);
          try {
            await sendRequest(mode, {action:"decide", id:row.id, before:row.status, status}, key);
            if (request === generation) await update();
          } catch (err) {
            article.querySelector("[role=alert]").textContent = err.message;
            buttons.forEach(button=>button.disabled = false);
          }
        };
        list.append(article);
      }
    } catch (err) {
      if (request !== generation) return;
      alert.textContent = err.message;
      list.textContent = "";
      key = "";
      queue.hidden = !preview;
      unlock.hidden = preview;
    }
  }
  unlock.onsubmit = event => {
    event.preventDefault();
    key = unlock.elements.key.value.trim();
    unlock.reset();
    update();
  };
  previous.onclick = () => {offset = Math.max(0, offset - 20); update();};
  next.onclick = () => {offset += 20; update();};
  type.onchange = state.onchange = () => {offset = 0; update();};
  queue.querySelector("#reload").onclick = update;
  if (preview) {
    root.closest(".request-wrap").querySelector("#clear-preview").onclick = () => {
      sessionStorage.removeItem("caio:preview-requests");
      offset = 0;
      update();
    };
    update();
  } else {
    queue.querySelector("#lock").onclick = () => {
      generation++;
      key = "";
      offset = 0;
      unlock.hidden = false;
      list.replaceChildren();
      queue.hidden = true;
      unlock.elements.key.focus();
    };
  }
}
