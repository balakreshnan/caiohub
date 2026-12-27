// Shared by the browser and the Vercel function. Keep request IDs stable.
// Set startsAt to an ISO timestamp with a UTC offset once a date is confirmed.
const circles = [
  ["Executive Council", "CAIOs, CIOs, CTOs, and CDOs who set enterprise priorities and report to the board."],
  ["AI Leadership Network", "VPs, directors, architects, and program leads bringing AI into day-to-day work."],
  ["Future CAIOs", "Emerging leaders looking for mentorship as they take on broader AI responsibilities."]
];
const roundtables = [
  {
    id: "coe", title: "Building an AI Center of Excellence", startsAt: null,
    topic: "Leadership", symbol: "columns", guide: "first-90-days",
    summary: "Decide which responsibilities belong with a central team and which should stay with business units.",
    agenda: ["Bring a decision that two teams both think they own.", "Compare how peers split funding, standards, and delivery.", "Sketch a one-page charter for your next leadership meeting."]
  },
  {
    id: "agents", title: "Who owns an AI agent after launch?", startsAt: null,
    topic: "Governance", symbol: "layers", guide: "governance-framework",
    summary: "Walk through an agent failure with peers. Work out who can pause it, investigate, and authorize a restart.",
    agenda: ["Pick a workflow where an agent can act on a customer’s behalf.", "Map the handoffs between product, operations, and risk.", "Write a restart rule that an on-call team could use."]
  },
  {
    id: "value", title: "Taking AI results to the board", startsAt: null,
    topic: "Value & ROI", symbol: "chart", guide: "board-brief",
    summary: "Turn a claim about hours saved into a decision about whether to fund the next phase of a pilot.",
    agenda: ["Bring a pilot metric and its baseline.", "Test whether the gain appears in costs, capacity, or service quality.", "Draft a board recommendation with a clear threshold for expansion."]
  }
];

function openRoundtable(id) {
  return roundtables.find(item => item.id === id && (!item.startsAt || Date.parse(item.startsAt) > Date.now()));
}

function requestTitle(kind) {
  if (kind === "membership") return "Founding membership";
  return roundtables.find(item => item.id === kind)?.title || "Roundtable";
}

// Accept only fields the organizer needs. The server owns IDs and decisions.
function validateRequest(data) {
  const text = (key, max) => {
    const value = typeof data[key] === "string" ? data[key].trim() : "";
    return value.length <= max ? value : "";
  };
  const kind = data.kind;
  const member = kind === "membership";
  if (!member && !openRoundtable(kind)) throw new Error("Registration is closed for this session.");
  const name = text("name", 100);
  const email = text("email", 254).toLowerCase();
  const role = text("role", 100);
  const company = text("company", 120);
  const note = text("note", 600);
  const circle = member ? text("circle", 60) : "";
  const zone = member ? "" : text("zone", 80);
  if (!name || !role || !company || !/^[^\s@<>?&#]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) {
    throw new Error("Check your name, work email, role, and organization.");
  }
  if (member && (!circles.some(([title]) => title === circle) || !note)) {
    throw new Error("Select a group and tell us what you’d like to discuss.");
  }
  if (!member && !zone) throw new Error("Enter your time zone so we can plan the session.");
  if (data.note?.length > 600 || data.website || data.consent !== "yes") {
    throw new Error("Check your response and consent before submitting.");
  }
  return {kind, name, email, role, company, note, circle, zone};
}

if (typeof module !== "undefined") module.exports = {validateRequest};
