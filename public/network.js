const spotlights = [
  {
    name: "Lan Guan", company: "Accenture", art: "path",
    title: "Which workflows deserve a bigger bet?",
    summary: "Guan describes how AI agents can take on parts of a workflow across industries, from financial services to life sciences. She also looks at the difficulty of getting separate systems to work together.",
    question: "Where does work still wait for someone to move information between tools?",
    source: "Knowledge at Wharton", date: "May 2025", format: "Listen to interview",
    url: "https://knowledge.wharton.upenn.edu/podcast/where-ai-works/ai-at-scale-revolutionizing-enterprise-strategy-and-growth/",
    guide: "prioritizer"
  },
  {
    name: "Karandeep Singh", company: "UC San Diego Health", art: "columns",
    title: "What does responsible adoption look like?",
    summary: "Singh pairs the formal review of new tools with regular office hours for staff. His team also studies whether the tools make a difference in everyday work.",
    question: "Which frontline team could tell you where your rollout plan breaks down?",
    source: "America’s Essential Hospitals", date: "August 2025", format: "Read interview",
    url: "https://essentialhospitals.org/responsible-ai-in-health-care-a-qa-with-uc-san-diego-healths-chief-ai-officer/",
    guide: "adoption"
  },
  {
    name: "Philippe Rambach", company: "Schneider Electric", art: "sea",
    title: "How do you choose a useful AI project?",
    summary: "Rambach starts with the change customers want to see, such as lower energy use. That gives teams a way to judge whether a new model will help them deliver it.",
    question: "Can your sponsor describe the customer outcome without naming a technology?",
    source: "AI Magazine", date: "July 2025", format: "Read interview",
    url: "https://aimagazine.com/articles/ltw-2025-interview-with-schneider-electrics-caio",
    guide: "measurement"
  }
];

function networkNav(active) {
  const links = [
    ["network", "Overview"], ["network/roundtables", "Roundtables"],
    ["network/spotlight", "CAIO Spotlight"], ["resource/maturity", "AI maturity"],
    ["network/status", "My requests"]
  ];
  return `<nav class="network-nav" aria-label="CAIO Network">
    ${links.map(([url, title]) => `<a href="#${url}" ${url.split("/").pop() === active ? 'aria-current="page"' : ""}>${title}</a>`).join("")}
  </nav>`;
}

function networkHome() {
  document.title = "CAIO Network — CAIO Hub";
  const features = [
    openRoundtable("coe") ?
      ["calendar", "Executive roundtables", requestTitle("coe"), "Bring a decision about team ownership to a small group of peers.", "network/register/coe", "View session"] :
      ["calendar", "Executive roundtables", "Compare notes with AI leaders", "Bring a decision to a small group of peers for an hour of discussion.", "network/roundtables", "Explore sessions"],
    ["mic", "CAIO Spotlight", "Lan Guan on scaling AI at Accenture", "Hear how a Chief AI Officer chooses where to invest in AI agents.", "network/spotlight", "Explore interviews"],
    ["chart", "AI maturity assessment", "Where does your AI program stand?", "Answer ten questions and get a 90-day plan tailored to your priorities.", "resource/maturity", "Take the assessment"]
  ];
  return `<section class="network-hero">
    <img src="art/network.webp" alt="" width="1774" height="887" fetchpriority="high">
    <div class="wrap">
      <div class="kicker">Founding membership</div>
      <h1>The CAIO <em>Network.</em></h1>
      <p>Meet the people leading AI across organizations. Bring a decision you’re facing and hear how others handled it.</p>
      <div class="actions"><a class="button" href="#network/apply">Apply to join ${icon("right")}</a>
        <a class="button secondary" href="#network/roundtables">View roundtables</a></div>
    </div>
  </section>
  <section class="network-content">
    <h2>Inside the network</h2>
    <div class="network-grid">${features.map(([symbol, tag, title, text, url, cta]) =>
      `<a href="#${url}"><div class="kicker">${icon(symbol)}${tag}</div>
        <h3>${title}</h3><p>${text}</p><span class="link">${cta} ${icon("right")}</span></a>`).join("")}
    </div>
  </section>
  <section class="network-invite">
    <div><h2>Find your peers</h2><p>Choose a group when you apply. Founding membership is free and each application gets a personal review.</p>
    <a href="#network/apply" class="link">Apply for membership ${icon("right")}</a></div>
    <div>${circles.map(([name, text])=>`<div><h3>${name}</h3><p>${text}</p></div>`).join("")}</div>
  </section>`;
}

function eventTime(event) {
  return event.startsAt ? new Date(event.startsAt).toLocaleString(undefined, {dateStyle:"medium", timeStyle:"short"}) +
    " · " + escapeHTML(Intl.DateTimeFormat().resolvedOptions().timeZone) : "Date to be confirmed";
}

function roundtableList() {
  return `<div class="network-list">
    ${showTitle("Executive roundtables", "One decision, 60 minutes, and a small group of AI leaders online. Bring an example you can share in confidence. No recordings or sales pitches.")}
    ${roundtables.map(item=>`<article class="event-row">
      <span class="tile">${icon(item.symbol)}</span>
      <div><div class="kicker">${item.topic}</div>
        <h2>${item.title}</h2><p>${item.summary}</p>
        <div class="event-date">${icon("calendar")} ${eventTime(item)}</div>
      </div>
      ${openRoundtable(item.id) ? `<a class="button secondary" href="#network/register/${item.id}">Register ${icon("right")}<span class="sr-only"> for ${item.title}</span></a>` : "<strong>Registration closed</strong>"}
    </article>`).join("")}
    <p class="network-note">Request a seat in the session that fits your work. Organizers review each registration and share meeting details with confirmed participants.</p>
  </div>`;
}

function spotlightList() {
  return `<div class="network-list">
    ${showTitle("CAIO Spotlight", "Three conversations about leading AI, selected from published interviews. Roles reflect the time of each interview.")}
    ${spotlights.map(person=>`<article class="profile-story">
      <div>
        <img src="art/${person.art}.webp" alt="" width="1000" height="444">
        <h2>${person.name}</h2><p>Chief AI Officer · ${person.company}</p>
      </div>
      <div><div class="kicker">${person.source} · ${person.date}</div>
        <h3>${person.title}</h3><p>${person.summary}</p>
        <details><summary>Discuss with your team</summary>
          <p>${person.question}</p><a class="link" href="#resource/${person.guide}">${byId(person.guide).title} ${icon("right")}</a>
        </details>
        ${externalLink(person.url, person.format, "button secondary")}
      </div>
    </article>`).join("")}
    <p class="network-note">These independent profiles link to the original publishers. Inclusion does not imply membership or endorsement.</p>
  </div>`;
}

function networkPage(section, eventId) {
  const active = section === "register" ? "roundtables" : section || "network";
  const page = document.createElement("div");
  page.className = "network-page";
  $("#view").innerHTML = networkNav(active);
  $("#view").append(page);
  if (!section) page.innerHTML = networkHome();
  else if (section === "roundtables") page.innerHTML = roundtableList();
  else if (section === "spotlight") page.innerHTML = spotlightList();
  else if (["apply","review","register","status"].includes(section)) requestsPage(page, section, eventId);
  else page.innerHTML = showTitle("Page not found", "Choose a section of the network above.");
  if (section !== "review") $("#view").insertAdjacentHTML("beforeend",
    '<div class="review-link"><a href="#network/review">Organizer review</a></div>');
}
