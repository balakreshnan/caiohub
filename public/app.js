const $ = selector => document.querySelector(selector);
const iconPaths = {
  mail: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  azure: '<g stroke="none"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/></g>',
  google: '<g stroke-width="4"><path stroke="#4285f4" d="M12 12h9q0 5-3.2 7"/><path stroke="#34a853" d="M17.8 19A9 9 0 0 1 4 16"/><path stroke="#fbbc05" d="M4 16a9 9 0 0 1 0-8"/><path stroke="#ea4335" d="M4 8A9 9 0 0 1 18 5"/></g>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4M8 15h2m4 0h2"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  Medium: '<g fill="currentColor" stroke="none"><ellipse cx="7" cy="12" rx="6.8" ry="7"/><ellipse cx="17.4" cy="12" rx="3.15" ry="6.5"/><ellipse cx="22.6" cy="12" rx="1.15" ry="5.9"/></g>',
  Article: '<path fill="currentColor" stroke="none" d="M3 2h18v2H3zm0 4h18v2H3zm0 4h18v12l-9-5-9 5Z"/>',
  Video: '<path fill="currentColor" fill-rule="evenodd" stroke="none" d="M12 4C1 4 1 4.4 1 12s0 8 11 8 11-.4 11-8 0-8-11-8ZM10 8.3v7.4l6.3-3.7Z"/>',
  search: '<circle cx="10.7" cy="10.7" r="7.5"/><path d="m16.2 16.2 5.1 5.1"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.4L5 21V4a1 1 0 0 1 1-1Z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  diagonal: '<path d="M6 18 18 6M6 6h12v12"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.3 5.7L8 16l2.3-5.7Z"/>',
  target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.5"/>',
  columns: '<path d="m2 8 10-5 10 5H2Zm3 3v7m4.5-7v7m5-7v7m4.5-7v7M2 21h20"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m0-17a4 4 0 0 1 0 8m3 3q3 1 3 5v1"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V6m5 10V9"/>',
  Playbook: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
  Framework: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  Template: '<path d="M6 2h8l5 5v15H5V2Zm7 0v6h6M9 12h6m-6 5h6"/>',
  Tool: '<path d="M20.5 6.2 16 10.7 13.3 8l4.5-4.5a6 6 0 0 0-7.4 7.6L3 18.5A1.8 1.8 0 0 0 5.5 21l7.4-7.4a6 6 0 0 0 7.6-7.4Z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>',
  print: '<path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1"/>'
};
const icon = name => `<svg class="icon ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
const escapeHTML = str => str.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");

let toastTimer;
function notify(message) {
  $(".toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $(".toast").textContent = "", 3200);
}

// Fall back to in-memory state if the browser restricts local file storage.
const memory = new Map();
function read(key, fallback) {
  if (memory.has(key)) return memory.get(key);
  try { return JSON.parse(localStorage.getItem("caio:" + key)) ?? fallback; }
  catch { return fallback; }
}
function storeLocal(key, value) {
  memory.set(key, value);
  try { localStorage.setItem("caio:" + key, JSON.stringify(value)); }
  catch { notify("Browser storage unavailable. Changes will last for this visit only."); }
}
function download(name, value, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([value], {type: type + ";charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const byId = id => resources.find(item => item.id === id);
// Only these routes can become public documents. Saved data, applications and
// organizer screens remain in the browser and never enter the static build.
const publicPages = new Set([
  "home", "start", "library", "tools", "insights", "about",
  "network", "network/roundtables", "network/spotlight",
  ...Object.keys(topics).map(topic => "library/" + topic),
  ...library.map(item => "resource/" + item.id)
]);
const builtPage = document.body.dataset.page;
function pagePath(route) {
  return route === "home" ? "/" : "/" + route;
}
function linkPages(root) {
  if (!builtPage) return; // Keep file previews and the source dev server usable.
  for (const link of root.querySelectorAll('a[href^="#"]')) {
    const route = link.hash.slice(1);
    if (publicPages.has(route)) link.href = pagePath(route);
    else if (route === "main") link.href = pagePath(builtPage) + "#main";
    else link.href = "/" + link.hash;
  }
}
const sourceIcon = { Medium: "Medium", Substack: "Article", YouTube: "Video" };
const resourceIcon = item => icon(sourceIcon[item.source] || item.type);
const mediaTime = item => item.minutes ? ` · ${item.minutes} min read` : item.duration ? " · " + item.duration : "";
let saved = new Set(read("saved", []));
const byTopic = (key, value) => `<a href="#library/${key}">${icon(value.icon)}${value.name}${icon("diagonal")}</a>`;
const topicLinks = Object.entries(topics).map(([key, value]) => byTopic(key, value)).join("");

function saveButton(item, full = false) {
  const active = saved.has(item.id);
  const action = active ? "Remove from saved" : "Save";
  return `<button class="save ${full ? "button secondary" : "icon-btn"}" data-save="${item.id}" title="${action}" aria-label="${action} · ${item.title}" aria-pressed="${active}">
    ${icon("bookmark")}${full ? (active ? "Saved" : "Save") : ""}
  </button>`;
}

function meta(item) {
  const format = item.source || item.type;
  return `<div class="meta">${resourceIcon(item)}${format}<span></span>${topics[item.topic].name}${mediaTime(item)}</div>`;
}

function externalLink(url, content, className = "") {
  return `<a class="${className}" href="${url}" target="_blank" rel="noopener noreferrer">${content}${icon("diagonal")}<span class="sr-only"> (opens in a new tab)</span></a>`;
}

function profileLinks() {
  return Object.entries(profiles).map(([name, url]) =>
    externalLink(url, icon(sourceIcon[name]) + name, "link")
  ).join("");
}

function mediaLink(item) {
  const label = (item.type === "Video" ? "Watch" : "Read") + " on " + item.source + mediaTime(item);
  return `<div class="media-link">
    ${externalLink(item.url, `<span class="kicker">${resourceIcon(item)} ${label}</span><span class="media-title">${item.title}</span>`)}
    ${saveButton(item)}
  </div>`;
}

function selectionPanel(selection, featured = false) {
  const { topic, question, prompt, read, watch, guide } = selection;
  const companion = byId(guide);
  return `<article class="selection">
    <div>
      <p class="kicker">${featured ? "From " + author : topics[topic].name}</p>
      <${featured ? "h3" : "h2"}>${question}</${featured ? "h3" : "h2"}>
      <p>${prompt}</p>
      ${featured ? `<a class="link" href="#library?q=Medium&amp;format=Article">Browse the Medium reading list ${icon("right")}</a>
        <div class="profiles">${profileLinks()}</div>` :
        `<a class="link" href="#resource/${guide}">${companion.title} ${icon("right")}</a>`}
    </div>
    <div class="media-links">${mediaLink(read)}${mediaLink(watch)}</div>
  </article>`;
}

function insightsPage() {
  $("#view").innerHTML = `<div class="insights">
    ${showTitle("Read & watch", "Explore decisions facing AI leaders through articles and video walkthroughs by " + author + ".")}
    <div class="profiles">${profileLinks()}</div>
    ${selectionPanel(selections[0])}
    <section class="reading-list">
      <h2>More CAIO reading on Medium</h2>
      ${furtherReading.map(item => row(item)).join("")}
    </section>
    <h2 class="pair-heading">Substack articles &amp; videos</h2>
    ${selections.slice(1).map(pair => selectionPanel(pair)).join("")}
  </div>`;
}

function card(item) {
  return `<article class="card">
    <div class="image"><img src="art/${item.art}.webp" width="1000" height="444" alt=""></div>
    <div class="card-body">${meta(item)}
      <h3><a href="#resource/${item.id}">${item.title}</a></h3>
      <p>${item.description}</p>
    </div>
    ${saveButton(item)}
  </article>`;
}

function row(item, number) {
  const title = item.url ? externalLink(item.url, item.title) : `<a href="#resource/${item.id}">${item.title}</a>`;
  return `<article class="row">
    <span class="tile">${number || resourceIcon(item)}</span>
    <div>${meta(item)}<h3>${title}</h3>
    <p>${item.description}</p></div>
    ${saveButton(item)}
  </article>`;
}

const searchRecords = resources.map(item => ({
  item,
  text: [item.title, item.description, topics[item.topic].name, item.type + "s", item.source, item.url && author,
    item.source === "Medium" && "CAIO Chief AI Officer", item.template, item.sections?.flat().join(" ")].filter(Boolean).join(" ").toLowerCase()
}));
function findResources(input) {
  const words = input.trim().toLowerCase().split(/\s+/);
  return searchRecords.filter(({text}) => words.every(word => text.includes(word))).map(({item}) => item);
}

function showTitle(title, intro) {
  document.title = title + " — CAIO Hub";
  return `<div class="page-heading"><h1>${title}</h1><p>${intro}</p></div>`;
}

const dialog = $("#search");
function quickResults() {
  const text = $("#query").value.trim();
  const results = text ? findResources(text) : library.slice(0, 3);
  $("#matches").innerHTML = `<div class="kicker" role="status">${text ? results.length + " results" : "Featured resources"}</div>
    ${results.map(item => item.url
      ? externalLink(item.url, `${resourceIcon(item)}<span>${item.title}<small>${item.source}${mediaTime(item)}</small></span>`)
      : `<a href="#resource/${item.id}">${icon(item.type)}<span>${item.title}</span>${icon("right")}</a>`
    ).join("") || "<p>Try a different term, like “pilot” or “governance”.</p>"}`;
  linkPages($("#matches"));
}
function openSearch() {
  closeMenus();
  $("#query").value = "";
  quickResults();
  dialog.showModal();
  $("#query").focus();
}
$("#find").onclick = openSearch;
$("#close-search").onclick = () => dialog.close();
$("#query").oninput = quickResults;
$("#quick-search").onsubmit = e => {
  e.preventDefault();
  $("#matches a")?.click();
};
dialog.addEventListener("click", e => {
  if (e.target === dialog || e.target.closest("a")) dialog.close();
});

function listPage(page, topic) {
  const isSaved = page === "saved";
  const toolsOnly = page === "tools";
  const category = page === "library" && Object.hasOwn(topics, topic) ? topics[topic] : null;
  const heading = isSaved ? showTitle("Saved resources", "Your reading list is stored in this browser.") :
    toolsOnly ? showTitle("Interactive tools", "Assess AI maturity, compare projects, check readiness, and model the value of a pilot.") :
    category ? showTitle(category.name + " resources", category.summary) :
    showTitle("Resource library", "Search playbooks, frameworks, templates, tools, articles from Medium and Substack, and YouTube videos.");
  const types = [...new Set(resources.map(item => item.type))];
  $("#view").innerHTML = `<div class="collection">${heading}
    ${toolsOnly ? "" : `<div class="filters">
      <label>${icon("search")}<input type="search" aria-label="Search this collection" placeholder="Search resources…" id="filter-query"></label>
      <select aria-label="Topic" id="filter-topic"><option value="">All topics</option>${Object.entries(topics).map(([key, value]) => `<option value="${key}">${value.name}</option>`).join("")}</select>
      <select aria-label="Resource type" id="filter-type"><option value="">All formats</option>${types.map(type => `<option value="${type}">${type}s</option>`).join("")}</select>
    </div>`}
    <div id="count" class="kicker" role="status"></div><div id="results"></div></div>`;
  const topicFilter = $("#filter-topic");
  const formatFilter = $("#filter-type");
  const q = $("#filter-query");
  if (topicFilter && Object.hasOwn(topics, topic)) topicFilter.value = topic;
  const update = () => {
    const results = findResources(q?.value || "").filter(item =>
      (!isSaved || saved.has(item.id)) && (!toolsOnly || item.type === "Tool") &&
      (!topicFilter?.value || topicFilter.value === item.topic) && (!formatFilter?.value || formatFilter.value === item.type));
    $("#count").textContent = results.length + (results.length === 1 ? " resource" : " resources");
    $("#results").innerHTML = results.map(item => row(item)).join("") ||
      (isSaved && saved.size === 0 ?
        `<div class="empty">${icon("bookmark")}<h2>Your reading list is empty</h2><p>Use a bookmark on any resource to save it here.</p><a class="button" href="#library">Explore resources ${icon("right")}</a></div>` :
        '<div class="empty"><h2>No matching resources</h2><button class="button secondary" id="clear">Clear filters</button></div>');
    linkPages($("#results"));
    if ($("#clear")) $("#clear").onclick = () => {
      topicFilter.value = q.value = formatFilter.value = "";
      update();
      q.focus();
    };
  };
  if (!toolsOnly) {
    q.oninput = topicFilter.onchange = formatFilter.onchange = update;
    const sync = () => {
      const params = new URLSearchParams();
      if (q.value) params.set("q", q.value);
      if (formatFilter.value) params.set("format", formatFilter.value);
      const hash = "#" + page + (topicFilter.value ? "/" + topicFilter.value : "") + (params.size ? "?" + params : "");
      const route = hash.slice(1);
      history.replaceState(null, "", builtPage && publicPages.has(route) ? pagePath(route) : hash);
      if (!isSaved) {
        const selected = topics[topicFilter.value];
        const title = selected ? selected.name + " resources" : "Resource library";
        $(".collection h1").textContent = title;
        $(".collection .page-heading p").textContent = selected?.summary ||
          "Search playbooks, frameworks, templates, tools, articles from Medium and Substack, and YouTube videos.";
        document.title = title + " — CAIO Hub";
      }
    };
    const params = new URLSearchParams(location.hash.split("?")[1]);
    q.value = params.get("q") || "";
    formatFilter.value = params.get("format") || "";
    $(".filters").addEventListener("input", sync);
    $("#results").addEventListener("click", event => {
      if (event.target.closest("#clear")) sync();
    });
  }
  update();
}

function resourcePage(item) {
  document.title = item.title + " — CAIO Hub";
  const next = byId(item.next);
  $("#view").innerHTML = `${item.id === "maturity" ? networkNav("maturity") : ""}<article class="reader ${item.type === "Tool" ? "wide" : ""}">
    <div class="reader-actions">
      <a href="#library" class="link">${icon("back")} Resource library</a>
      <div class="actions"><button class="icon-btn" title="Print or save as PDF" id="print" aria-label="Print or save as PDF">${icon("print")}</button>${saveButton(item, true)}</div>
    </div>
    ${meta(item)}
    ${showTitle(item.title, item.description)}
    ${item.art && item.type !== "Tool" ? `<img class="banner" src="art/${item.art}.webp" alt="">` : ""}
    ${item.sections?.map(([title, ...paragraphs]) => `<section class="prose"><h2>${title}</h2>${paragraphs.map(p=>`<p>${p}</p>`).join("")}</section>`).join("") || ""}
    ${item.template ? `<div class="editor">
      <label for="template">Edit your copy</label><p>Download your changes before leaving this page.</p>
      <textarea id="template" spellcheck="true"></textarea>
      <div class="print-copy"></div>
      <div class="actions">
        <button class="button" id="export">${icon("download")} Download .txt</button>
        <button class="button secondary" id="copy">${icon("copy")} Copy text</button>
      </div></div>` : ""}
    ${item.type === "Tool" ? '<div id="workbench"></div>' : ""}
    ${selections.filter(pair => pair.guide === item.id).map(pair => `
      <aside class="companion">
        <p class="kicker">Read &amp; watch with ${author}</p>
        <h2>${pair.question}</h2>
        <div class="media-links">${mediaLink(pair.read)}${mediaLink(pair.watch)}</div>
      </aside>`).join("")}
    <aside>
      <p class="kicker">Related reading</p>
      ${furtherReading.filter(article => article.guide === item.id).map(article => row(article)).join("")}
      ${row(next)}
    </aside>
  </article>`;
  $("#print").onclick = () => window.print();
  if (item.template) {
    const editor = $("#template");
    editor.value = item.template;
    editor.oninput = () => $(".print-copy").textContent = editor.value;
    editor.oninput();
    $("#export").onclick = () => download(item.id + ".txt", editor.value);
    $("#copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(editor.value);
        notify("Template copied");
      } catch {
        editor.select();
        notify("Text selected. Press Ctrl+C or ⌘C to copy.");
      }
    };
  }
  if (item.type === "Tool") tools[item.id]($("#workbench"));
}

function guidePage() {
  const steps = ["first-90-days","intake","prioritizer","pilot-plan","readiness","value","board-brief"];
  $("#view").innerHTML = `<div class="collection">
    ${showTitle("Start here", "New to the CAIO role? Follow this seven-step path from your first executive conversation to a board decision on an AI pilot.")}
    ${steps.map((id, i) => row(byId(id), "0" + (i + 1))).join("")}</div>`;
}
function aboutPage() {
  $("#view").innerHTML = `<article class="reader">
    ${showTitle("About CAIO Hub", "A working field guide for Chief AI Officers and the people leading AI programs across an organization.")}
    <img src="art/hero.webp" class="banner" alt="">
    <div class="prose">
      <h2>Start with a decision</h2>
      <p>What should your team pilot first? Who can approve a rollout? What evidence belongs in the next board update? CAIO Hub brings together short playbooks, editable templates, frameworks, and interactive tools to help you answer those questions.</p>
      <p>Use the examples as starting points. Adapt the scoring, review steps, and assumptions to your organization and check them with the people responsible for each decision.</p>
      <h2>More from ${author}</h2>
      <p>Explore the <a href="#library?q=Medium&amp;format=Article">Medium reading list</a> for guidance on building an AI Center of Excellence, choosing a data strategy, and organizing delivery teams. <a href="#insights">Read &amp; Watch</a> pairs articles with video walkthroughs.</p>
      <div class="profiles">${profileLinks()}</div>
      <h2>Connect with peers</h2>
      <p>Explore the <a href="#network">CAIO Network</a> for executive roundtables and interviews. You can take the <a href="#resource/maturity">AI maturity assessment</a> without joining.</p>
      <h2>How your information is used</h2>
      <p>Search and tools run locally. Saved resources, assessments, and your prioritization matrix stay in this browser until you remove them or clear site data. Template edits and calculator inputs last only while you have the resource open.</p>
      <p>Live registration uses Supabase Auth to verify your email. Requesting a code creates an authentication record. After verification, we save your application in Supabase for organizer review. Resend handles confirmation and approval emails. This browser saves a private lookup code so you can check the decision in <a href="#network/status">My requests</a>.</p>
    </div>
    <div class="actions"><a class="button" href="#start">Start here ${icon("right")}</a><a class="button secondary" href="#library">Explore resources</a></div></article>`;
}
const menu = $("#menu");
const topicsTrigger = $("#topics-trigger");
function toggleTopics(open) {
  $("#topics-list").hidden = !open;
  topicsTrigger.setAttribute("aria-expanded", open);
}
function toggleMenu(open) {
  if ($("#nav").classList.contains("open") === open) return;
  $("#nav").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
  menu.innerHTML = icon(open ? "close" : "menu");
}
function closeMenus() {
  toggleMenu(false);
  toggleTopics(false);
}
topicsTrigger.onclick = () => toggleTopics($("#topics-list").hidden);
menu.onclick = e => {
  const open = !$("#nav").classList.contains("open");
  toggleMenu(open);
  if (open && e.detail === 0) $("#nav a").focus();
};
document.addEventListener("focusin", e => {
  if (!e.target.closest(".topics-menu")) toggleTopics(false);
  if (!e.target.closest(".site-header")) toggleMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (!$("#topics-list").hidden) {
      toggleTopics(false);
      topicsTrigger.focus();
    } else if ($("#nav").classList.contains("open")) {
      toggleMenu(false);
      menu.focus();
    }
  }
  if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") ||
      (e.key === "/" && !e.target.matches("input,textarea,select"))) {
    e.preventDefault();
    if (!dialog.open) openSearch();
  }
});
document.addEventListener("click", e => {
  if (!e.target.closest(".topics-menu")) toggleTopics(false);
  const link = e.target.closest("a");
  if (link || !e.composedPath().includes($(".site-header"))) closeMenus();
  if (link && link.hash && link.hash === location.hash) window.scrollTo(0, 0);
  const button = e.target.closest("[data-save]");
  if (!button) return;
  const id = button.dataset.save;
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  notify(saved.has(id) ? "Added to saved resources" : "Removed from saved resources");
  storeLocal("saved", [...saved]);
  if (location.hash.startsWith("#saved")) listPage("saved", currentRoute()[1]);
  document.querySelectorAll(`[data-save="${id}"]`).forEach(node => {
    const wrap = node.parentNode;
    const focused = document.activeElement === node;
    node.outerHTML = saveButton(byId(id), node.classList.contains("button"));
    if (focused) wrap.querySelector("[data-save]").focus({preventScroll: true});
  });
});

function currentRoute() {
  const hash = location.hash === "#main" ? "" : location.hash.slice(1).split("?")[0];
  return (hash || builtPage || "home").split("/");
}
const startTitle = document.title;
function render() {
  const legacy = location.hash.slice(1);
  if (builtPage && publicPages.has(legacy)) {
    location.replace(pagePath(legacy));
    return;
  }
  const [page, id, eventId] = currentRoute();
  const home = page === "home";
  closeMenus();
  if (dialog.open) dialog.close();
  if ($("#home-page")) $("#home-page").hidden = !home;
  $("#view").hidden = home;
  $("#view").replaceChildren();
  const active = page === "resource" ? (byId(id)?.type === "Tool" ? "tools" : "library") : page;
  document.querySelectorAll(".site-header a:not(.brand)").forEach(a => {
    if (a.hash === "#" + active || (builtPage && !a.hash && a.pathname === pagePath(active))) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (home) document.title = startTitle;
  else if (page === "network") networkPage(id, eventId);
  else if (["library","saved","tools"].includes(page)) listPage(page, id);
  else if (page === "resource" && library.some(item => item.id === id)) resourcePage(byId(id));
  else if (page === "insights") insightsPage();
  else if (page === "start") guidePage();
  else if (page === "about") aboutPage();
  else $("#view").innerHTML = showTitle("Page not found", "We couldn’t find that page.") + '<a class="button" href="#library">Browse the library</a>';
  linkPages(document);
  window.scrollTo(0, 0);
}
$("#year").textContent = new Date().getFullYear();
document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));
$("#topics-list").innerHTML = topicLinks;
if ($("#home-page")) {
  $("#topic-grid").innerHTML = topicLinks;
  $("#cards").innerHTML = library.slice(0, 3).map(card).join("");
  $("#spotlight").innerHTML = selectionPanel(selections[0], true);
}
$("footer .profiles").innerHTML = profileLinks();
$(".skip").onclick = e => {
  e.preventDefault();
  $("#main").focus();
};
window.addEventListener("hashchange", () => {
  render();
  $("#main").focus({preventScroll: true});
});
render();
