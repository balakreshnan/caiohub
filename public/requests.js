// Files and local previews use this tab only. A hosted production site must
// explicitly report live mode before the browser will send a submission.
async function networkSettings() {
  if (location.protocol === "file:" || (["localhost","127.0.0.1","[::1]"].includes(location.hostname) && location.host !== "localhost:4190")) return {mode:"preview"};
  const response = await fetch("/api/network", {cache:"no-store"});
  if (!response.ok) throw new Error();
  return response.json();
}

function previewRequest({action, data, id, before, status, offset, filter, kind, code, revision}) {
  const key = "caio:preview-requests";
  const rows = JSON.parse(sessionStorage.getItem(key) || "[]");
  const save = () => sessionStorage.setItem(key, JSON.stringify(rows));
  if (action === "code") return {sent:true};
  if (action === "submit") {
    if (code !== "246810") throw new Error("Enter the six-digit sample code.");
    if (rows.some(row => row.kind === data.kind && row.email === data.email)) {
      throw new Error("Already submitted for this email. Check My requests.");
    }
    const id = crypto.randomUUID();
    const time = new Date().toISOString();
    rows.unshift({...data, id, status:"pending", created_at:time, verified_at:time,
      welcome_sent_at:time, alert_sent_at:time, revision:0});
    save();
    return {id};
  }
  if (action === "list" || action === "export") {
    const matches = rows.filter(row => (!filter || row.status === filter) &&
      (!kind || (kind === "membership") === (row.kind === "membership")));
    if (action === "export") return {rows:matches};
    const count = condition => rows.filter(condition).length;
    return {rows: matches.slice(offset, offset + 20), more: matches.length > offset + 20,
      stats:{
        total:rows.length, pending:count(r=>r.status === "pending"), approved:count(r=>r.status === "approved"),
        declined:count(r=>r.status === "declined"), members:count(r=>r.kind === "membership" && r.status === "approved"),
        registrations:count(r=>r.kind !== "membership"), recent:count(r=>Date.parse(r.created_at) >= Date.now()-30*86400000),
        unsent:0
      }};

  }
  const row = rows.find(row => row.id === id);
  if (!row) throw new Error("No request found. Check your code.");
  if (action === "decide") {
    if (row.status !== before || row.revision !== revision) throw new Error("The request changed. Refresh the queue.");
    row.revision++;
    row.status = status;
    row.approval_sent_at = status === 'approved' ? new Date().toISOString() : null;
    save();
  }
  return row;
}

async function sendRequest(mode, body) {
  if (mode === "preview") return previewRequest(body);
  if (!["live","setup"].includes(mode)) throw new Error("Requests are unavailable.");
  const headers = {"Content-Type":"application/json"};
  let response, result;
  try {
    response = await fetch("/api/network", {method:"POST", headers, body:JSON.stringify(body), redirect:"error", signal:AbortSignal.timeout(35000)});
    result = await response.json();
  } catch {
    throw new Error("Couldn’t reach the network. Check your connection and try again.");
  }
  if (!response.ok) {
    const error = new Error(result.error || "Please try again later.");
    error.status = response.status;
    throw error;
  }
  return result;
}

async function requestsPage(page, section, eventId) {
  const titles = {apply:"Founding membership", register:"Roundtable registration", status:"My requests", review:"Organizer review"};
  document.title = titles[section] + " — CAIO Hub";
  page.innerHTML = '<p role="status">Loading…</p>';
  let mode, providers;
  try { ({mode,providers} = await networkSettings()); } catch { mode = "closed"; }
  if (!page.isConnected) return;
  if (!["live","preview"].includes(mode) && !(mode === "setup" && section === "review")) {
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
  if (section === "review") organizerView(root, mode, providers);
  else if (section === "status") receiptView(root, mode);
  else if (section === "register" && !openRoundtable(eventId)) {
    root.innerHTML = '<p>Registration is unavailable for this event.</p><a class="link" href="#network/roundtables">See all roundtables</a>';
  } else requestForm(root, mode, section === "register" ? openRoundtable(eventId) : null);
}

function requestForm(root, mode, event) {
  const preview = mode === "preview";
  const kind = event?.id || "membership";
  const cta = event ? "Verify & request a seat" : "Verify & submit";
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
          <li>Verify your email with a one-time code. An organizer will then review your application.</li>
          <li>Check your decision in <a href="#network/status">My requests</a>.</li>
          <li>If approved, you’ll receive a welcome email with next steps.</li>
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
        <span>${preview ? "I understand this is a test in this tab only." : "I agree to email verification and to CAIO Hub storing these details to review my request and email me updates."}</span></label>
      <p role="alert"></p>
      <button type="submit" class="button">Send verification code ${icon("right")}</button>
    </form>
    <form id="verify-request" class="network-form" hidden>
      <div class="form-title"><h2>Verify your email</h2>${icon("mail")}</div>
      <p>${preview ? "Simulating a code for" : "We sent a one-time code to"} <strong id="code-target"></strong>.</p>
      ${preview ? '<div class="test-code">Sample code <strong>246810</strong><button type="button" id="fill-code" class="link">Use code</button></div>' : ""}
      <label>Verification code<input name="code" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6,10}" minlength="6" maxlength="10"></label>
      <p role="alert"></p>
      <button type="submit" class="button">${cta} ${icon("check")}</button>
      <div class="form-title"><button type="button" class="link" id="edit-form">Edit details</button>
        <button type="button" class="link" id="resend">Resend code</button></div>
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
  const verify = root.querySelector("#verify-request");
  const codeInput = verify.elements.code;
  const error = verify.querySelector("[role=alert]");
  const resend = verify.querySelector("#resend");
  let application;
  const setBusy = (target,value) => target.querySelectorAll("button").forEach(button=>button.disabled = value);
  async function issueCode() {
    await sendRequest(mode,{action:"code",data:application});
    verify.reset();
    error.textContent = "";
    form.hidden = true;
    verify.hidden = false;
    root.querySelector("#code-target").textContent = application.email;
    codeInput.focus();
    verify.scrollIntoView({block:"center"});
  }
  form.onsubmit = async e => {
    e.preventDefault();
    if (form.hidden || form.querySelector("[type=submit]").disabled) return;
    setBusy(form,true);
    alert.textContent = "";
    try {
      application = {...validateRequest({...Object.fromEntries(new FormData(form)),kind}),consent:"yes"};
      await issueCode();
    } catch (err) {alert.textContent = err.message;}
    finally {setBusy(form,false);}
  };
  resend.onclick = async () => {
    setBusy(verify,true);
    try {await issueCode(); notify(preview ? "Use the sample code again." : "A new code is on its way.");}
    catch (err) {error.textContent = err.message;}
    finally {setBusy(verify,false);}
  };
  root.querySelector("#edit-form").onclick = () => {
    verify.hidden = true;
    form.hidden = false;
    fields.email.focus();
  };
  if (preview) root.querySelector("#fill-code").onclick = () => {
    codeInput.value = "246810";
    codeInput.focus();
  };
  verify.onsubmit = async e => {
    e.preventDefault();
    if (verify.hidden || resend.disabled) return;
    setBusy(verify,true);
    error.textContent = "";
    try {
      const {id,confirmationPending} = await sendRequest(mode,{action:"submit",data:application,code:codeInput.value});
      if (!preview) storeLocal("receipts", [id, ...read("receipts", [])]);
      if (!root.isConnected) return;
      root.innerHTML = `<section class="collection request-confirm" tabindex="-1">
        <span class="tile">${icon("check")}</span>
        ${showTitle(preview ? "Test request saved" : event ? "Seat requested" : "Application received",
          preview ? "Your sample email is verified. Open the review queue in this tab to see the emails and approve or decline your request." :
          event ? "Your seat is pending review. Once confirmed, the organizer will follow up with meeting details." :
          "Your application is pending review. Check My requests for the organizer’s decision.")}
        ${confirmationPending ? "<p>Your request is saved. Your confirmation email is delayed. Keep the code below.</p>" : ""}
        <p>Keep this code private. Use it to look up your request${preview ? " in this tab" : " on another device"}.</p>
        <code>${escapeHTML(id)}</code>
        <div class="actions"><a class="button" href="${preview ? "#network/review" : "#network/status"}">${preview ? "Review test request" : "My requests"} ${icon("right")}</a>
          <a class="button secondary" href="${preview ? "#network/status" : "#network"}">${preview ? "My requests" : "Network overview"}</a></div>
      </section>`;
      root.firstElementChild.focus();
      window.scrollTo(0, 0);
    } catch (err) {
      error.textContent = err.message;
      setBusy(verify,false);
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

function loadExamples() {
  const key = "caio:preview-requests";
  const rows = JSON.parse(sessionStorage.getItem(key) || "[]");
  const examples = [
    ["Sam Taylor","membership","pending","VP of AI","How do I decide which pilots to scale?"],
    ["Maya Chen","coe","pending","Head of Data","Which decisions belong to the central team?"],
    ["Noah Kim","membership","approved","Chief AI Officer","What should we measure after launch?"],
    ["Priya Shah","value","approved","CIO","How do we validate time savings?"],
    ["Elena Ortiz","membership","approved","AI Director","What belongs in the board report?"],
    ["Jordan Lee","agents","declined","Product Lead","Who owns agent incident response?"]
  ];
  examples.forEach(([name,kind,status,role,note],i)=>{
    const email = "sample" + i + "@example.org";
    if (rows.some(r => r.email === email && r.kind === kind)) return;
    const time = new Date(Date.now() - (i+1)*86400000).toISOString();
    rows.push({id:crypto.randomUUID(),name,email,kind,status,role,note,company:"Example Group",
      circle:kind === "membership" ? circles[i%2][0] : "",zone:kind !== "membership" ? "UTC" : "",
      created_at:time,verified_at:time,welcome_sent_at:time,alert_sent_at:time,
      approval_sent_at:status === "approved" ? time : null,revision:0});
  });
  sessionStorage.setItem(key,JSON.stringify(rows));
}

function analytics(stats) {
  const {members,pending,registrations,recent,total,unsent} = stats;
  return `<section class="analytics" aria-label="Network totals">
    <div class="stat-grid">${[
      ["people", members, "Approved members"],["calendar", registrations, "Seat requests"],
      ["layers", pending, "Pending review"],["chart", recent, "New in 30 days"]
    ].map(([symbol,n,label])=>`<div>${icon(symbol)}<strong>${n}</strong><span>${label}</span></div>`).join("")}</div>
    <div class="distribution">
      <div class="form-title"><strong>All requests · ${total}</strong>
        <div class="legend">${["approved","pending","declined"].map(s=>`<span class="${s}">${statusLabel[s]} ${stats[s]}</span>`).join("")}</div>
      </div>
      <div class="status-chart" aria-hidden="true">${["approved","pending","declined"].map(s=>
        `<span class="${s}" style="width:${total ? 100*stats[s]/total : 0}%"></span>`).join("")}</div>
    </div>
    ${unsent ? `<p class="network-note">${unsent} request(s) have unsent email. Use Retry email on each affected entry.</p>` : ""}
  </section>`;
}

// Keep untrusted form text literal when opening the export in a spreadsheet.
function requestCSV(rows) {
  function cell(value) {
    let text = String(value ?? "");
    if (/^\s*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  }
  const fields = ["Received (UTC)","Verified (UTC)","Request","Status","Full name","Email","Job title","Organization","Group","Time zone","Note"];
  return "\uFEFF" + [fields,...rows.map(r=>[r.created_at,r.verified_at,requestTitle(r.kind),r.status,r.name,r.email,r.role,r.company,r.circle,r.zone,r.note])]
    .map(row=>row.map(cell).join(",")).join("\r\n");
}

function mailHistory(row, preview) {
  if (!row.verified_at) return "<p>This older request has no verified email. Ask the applicant to contact the organizer.</p>";
  const messages = networkMessages(row, location.origin);
  const destinations = {welcome:"Applicant confirmation",alert:"Organizer alert",approval:"Approval email"};
  return `<details class="mail-history"><summary>${preview ? "Preview emails" : "Email activity"}</summary>
    ${Object.entries(messages).filter(([type])=>type !== "approval" || row.status === "approved").map(([type,message])=>
      `<div><div class="kicker">${destinations[type]} · ${preview ? "Example" : row[type+"_sent_at"] ? "Accepted by Resend" : "Unsent"}</div>
        <strong>${escapeHTML(message.subject)}</strong>${preview ? `<p>${escapeHTML(message.text.replaceAll("null/#","CAIO Hub /#"))}</p>` : ""}
      </div>`).join("")}</details>`;
}

function organizerView(root, mode, providers) {
  const preview = mode === "preview";
  const outcome = new URLSearchParams(location.hash.split("?")[1]).get("auth");
  let offset = 0, generation = 0;
  root.innerHTML = `<div class="organizer">
    <div class="form-title"><div class="kicker">CAIO Network · Organizers</div>
      <div class="actions">${preview ? '<button id="examples" class="link">Load examples</button>' : ""}
        <button class="link" id="lock" hidden>Sign out</button>
      </div>
    </div>
    ${showTitle("Organizer dashboard","Review membership applications and roundtable requests.")}
    <div id="unlock" class="network-form" hidden>
      <h2>Organizer sign-in</h2>
      <p>${preview ? "Preview the sign-in flow with sample data. These buttons simulate sign-in in this tab." :
        "Use your approved organizer account. Only designated organizers can see requests."}</p>
      <div class="actions">${(preview ? ["azure","google"] : providers).map(p=>
        `<button class="button secondary" data-provider="${p}">${icon(p)} Continue with ${p === "azure" ? "Microsoft" : "Google"}</button>`).join("")}</div>
    </div>
    <p role="alert"></p>
    <div id="queue" hidden>
      <div id="analytics"></div>
      <div class="form-title dashboard-title">
        <h2>Review queue</h2><button class="button secondary" id="export-network">${icon("download")} Export CSV</button>
      </div>
      <div class="queue-filters actions">
        <select aria-label="Request type"><option value="">All requests</option><option value="membership">Membership</option><option value="events">Roundtables</option></select>
        <select aria-label="Decision"><option value="">All decisions</option>${Object.entries(statusLabel).map(([value, name])=>`<option value="${value}">${name}</option>`).join("")}</select>
        <button class="link" id="reload">Refresh</button>
      </div>
      <p class="queue-hint">CSV includes all matching pages and private contact details. Keep the file secure.</p>
      <div id="queue-rows" aria-live="polite"></div>
      <div class="actions"><button class="link" id="previous">Previous</button><button class="link" id="next">Next</button></div>
    </div>
  </div>`;
  const unlock = root.querySelector("#unlock");
  const queue = root.querySelector("#queue");
  const lock = root.querySelector("#lock");
  const alert = root.querySelector("[role=alert]");
  const list = queue.querySelector("#queue-rows");
  const [type, state] = queue.querySelectorAll("select");
  const previous = queue.querySelector("#previous");
  const next = queue.querySelector("#next");
  const csv = queue.querySelector("#export-network");
  const filters = () => ({kind:type.value,filter:state.value});
  function hideQueue(message) {
    generation++;
    alert.textContent = message;
    list.replaceChildren();
    root.querySelector("#analytics").replaceChildren();
    queue.hidden = lock.hidden = true;
    if (preview) root.querySelector("#examples").hidden = true;
    unlock.hidden = false;
  }
  function renderEntry(row) {
    const article = document.createElement("article");
    article.className = "review-entry";
    const canDecide = mode !== "setup" && row.verified_at;
    const actions = row.status === "pending" ? [["approved","Approve"],["declined","Decline"]] : [["pending","Reopen"]];
    article.innerHTML = `<div class="form-title"><div class="kicker">${requestTitle(row.kind)} · ${new Date(row.created_at).toLocaleDateString()}</div>${statusBadge(row.status)}</div>
      <h3>${escapeHTML(row.name)}</h3>
      <p>${[row.role,row.company,row.circle || row.zone,row.email].map(escapeHTML).join(" · ")}</p>
      ${row.note ? `<p class="response">${escapeHTML(row.note)}</p>` : ""}
      ${mailHistory(row,preview)}
      <div class="actions">
        ${canDecide ? actions.map(([value,label])=>`<button class="button ${value === "approved" ? "" : "secondary"}" data-decision="${value}">${label}</button>`).join("") : ""}
        ${canDecide && pendingMail(row).length ? '<button class="link" data-retry>Retry email</button>' : ""}
      </div><p role="alert"></p>`;
    article.onclick = async event => {
      const target = event.target.closest("button");
      if (!target) return;
      const status = target.dataset.decision;
      const buttons = article.querySelectorAll("button");
      buttons.forEach(btn=>btn.disabled = true);
      try {
        const result = await sendRequest(mode,{action:status ? "decide" : "retry",id:row.id,before:row.status,status,revision:row.revision});
        if (root.isConnected && !queue.hidden) {
          notify(result.missing?.length ? "Email pending. Check the request to retry." : status ? "Decision saved" : "Email submitted");
          await update();
        }
      } catch (err) {
        if (err.status === 401) return hideQueue(err.message);
        article.querySelector("[role=alert]").textContent = err.message;
        buttons.forEach(btn=>btn.disabled = false);
      }
    };
    list.append(article);
  }
  async function update() {
    const request = ++generation;
    alert.textContent = "";
    list.textContent = "Loading…";
    csv.disabled = previous.disabled = next.disabled = true;
    try {
      const {rows,more,stats} = await sendRequest(mode,{action:"list",offset,...filters()});
      if (request !== generation || !root.isConnected) return;
      if (!rows.length && offset) {offset -= 20; return update();}
      unlock.hidden = true;
      queue.hidden = lock.hidden = false;
      if (preview) root.querySelector("#examples").hidden = false;
      if (mode === "setup") alert.textContent = "Finish configuring email and administrator settings to enable submissions and decisions.";
      previous.hidden = offset === 0;
      next.hidden = !more;
      previous.disabled = next.disabled = false;
      csv.disabled = !rows.length;
      root.querySelector("#analytics").innerHTML = analytics(stats);
      list.innerHTML = rows.length ? "" : `<p class="network-note">No matching requests. ${preview ? '<a class="link" href="#network/apply">Try an application</a>' : ""}</p>`;
      rows.forEach(renderEntry);
    } catch (err) {
      if (request === generation) hideQueue(err.status === 401 && !outcome ? "" : err.message);
    }
  }
  csv.onclick = async () => {
    const request = generation;
    const query = filters();
    csv.disabled = true;
    try {
      const records = [];
      let after;
      do {
        const page = await sendRequest(mode,{action:"export",after,...query});
        if (generation !== request || !root.isConnected) return;
        records.push(...page.rows);
        after = page.after;
      } while (after);
      download("caio-network-" + new Date().toISOString().slice(0,10) + ".csv",requestCSV(records),"text/csv");
    } catch (err) {
      if (err.status === 401) hideQueue(err.message);
      else alert.textContent = err.message;
    } finally {if (generation === request) csv.disabled = false;}
  };
  previous.onclick = () => {offset = Math.max(0,offset-20); update();};
  next.onclick = () => {offset += 20; update();};
  type.onchange = state.onchange = () => {offset = 0; update();};
  queue.querySelector("#reload").onclick = update;
  lock.onclick = async () => {
    hideQueue("");
    if (!preview) {
      try {await sendRequest(mode,{action:"logout"});}
      catch {alert.textContent = "Couldn’t end the session. Close this browser and clear site cookies.";}
    }
  };
  unlock.onclick = event => {
    const provider = event.target.closest("[data-provider]")?.dataset.provider;
    if (!provider) return;
    if (preview) update();
    else location.assign("/api/auth?provider=" + provider);
  };
  if (preview) {
    root.querySelector("#examples").onclick = () => {
      loadExamples();
      type.value = state.value = "";
      offset = 0;
      update();
    };
    root.closest(".request-wrap").querySelector("#clear-preview").onclick = () => {
      sessionStorage.removeItem("caio:preview-requests");
      offset = 0;
      if (!queue.hidden) update();
    };
  }
  if (outcome && !preview) {
    history.replaceState(null,"","#network/review");
    hideQueue(outcome === "denied" ? "This account does not have organizer access. Check the approved Supabase user IDs." : "Sign-in failed. Try again with your configured provider.");
  } else update();
}
