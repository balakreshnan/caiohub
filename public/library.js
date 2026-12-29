// The first three entries appear on the homepage. Keep IDs stable for bookmarks and shared links.
const topics = {
  leadership: { name: "Leadership", icon: "compass", summary: "Define the Chief AI Officer’s mandate, prepare for board meetings, and build an AI Center of Excellence." },
  strategy: { name: "AI strategy", icon: "target", summary: "Assess your organization’s AI maturity, compare potential projects, and design a pilot with a clear decision point." },
  governance: { name: "Governance", icon: "columns", summary: "Set AI review criteria, assign decision rights, and document how teams will manage risk." },
  operations: { name: "AI operations", icon: "layers", summary: "Check pilot readiness and evaluate AI systems before and after release." },
  people: { name: "People & adoption", icon: "people", summary: "Plan workshops, introduce AI into an existing workflow, and learn from the teams using it." },
  value: { name: "Value & ROI", icon: "chart", summary: "Estimate the cost of an AI pilot and test whether time saved translates into measurable business value." }
};

const library = [
  {
    id: "first-90-days",
    title: "Your first 90 days as Chief AI Officer",
    type: "Playbook", topic: "leadership", art: "path",
    description: "Set your mandate, find an early win, and agree on what success looks like with your executive team.",
    sections: [
      ["Days 1–15 · Get the mandate in writing",
        "Ask the CEO, a business unit leader, and the head of technology the same question separately. “Which decision do you expect me to own that no one owns today?” Compare their answers before you negotiate a budget.",
        "Write a one-page charter naming the decisions you own, those you advise on, and the person who resolves disagreements. Include one outcome to improve this quarter. Ask your sponsor to correct it in writing."],
      ["Days 16–30 · Follow the work",
        "Watch someone perform a high-volume task from intake through review. Record where they wait, what they look up, what goes wrong, and who fixes it. Ask what they already use, including tools they pay for themselves.",
        "Build a list of current experiments with one line each for the owner, user, data involved, cost, and next decision. Pair duplicate efforts. Flag projects with no accountable owner for a sponsor decision."],
      ["Days 31–60 · Run one bounded experiment",
        "Choose a willing team with a measurable bottleneck and a manual fallback. Agree on the baseline, quality floor, review process, and stopping rule in advance. Include difficult cases in the trial.",
        "For example, a support lead could compare assisted and unassisted drafts on similar cases. Count review time, corrections, and reopened tickets. A faster draft that creates extra work downstream may be a poor trade."],
      ["Days 61–90 · Make the next decision",
        "Give the executive team a short decision memo. Show the baseline, the observed change, who benefited, what failed, and the cost of the next stage. Recommend expanding, changing, or ending the experiment.",
        "Finish the quarter with an owner for every live system, a regular review date, and a list of opportunities you declined. Explain what evidence would move each one back into consideration."]
    ],
    next: "board-brief"
  },
  {
    id: "governance-framework",
    title: "Enterprise AI governance framework",
    type: "Framework", topic: "governance", art: "columns",
    description: "Define review paths, decision rights, and a clear process for responding when an AI system fails.",
    sections: [
      ["1. Register the workflow",
        "Give each use case an owner and a one-sentence purpose. Record the users, affected people, inputs, vendor or model version, actions the system can take, and how to stop it. A single model may support several workflows with different consequences."],
      ["2. Choose a review path",
        "For a contained experiment with synthetic inputs and no live actions, have the owner document its limits, test plan, and expiry date. For internal work using live data, involve the relevant data owner and get agreement on access, retention, and human checks.",
        "For external decisions or actions that are hard to reverse, bring in the appropriate specialists and an executive approver. Document possible harms, escalation, appeals, and evidence from testing before discussing rollout. When consequences are unclear, pause for review."],
      ["3. Separate recommendation from approval",
        "The delivery lead proposes release and supplies the evidence. The business owner accepts the operational outcome. A reviewer outside the delivery team challenges the evidence for higher-impact workflows. Name the person who can block release and the person on call who can pause it."],
      ["4. Make approval expire",
        "Record the scope, conditions, review date, and change triggers. A new data source, a model change, or a move from drafting to sending messages should reopen the decision.",
        "Practice an incident with the team. Pause the workflow, route work to the fallback process, preserve relevant records, and assign a communications owner. Resume only after the named approver reviews the corrective test."]
    ],
    next: "intake"
  },
  {
    id: "prioritizer",
    title: "AI use case prioritization matrix",
    type: "Tool", topic: "strategy", art: "sea",
    description: "Compare potential pilots by business impact, feasibility, and readiness, then export a ranked shortlist.",
    next: "pilot-plan"
  },
  {
    id: "board-brief", title: "The one-page AI board brief",
    type: "Template", topic: "leadership",
    description: "Put the decision, evidence, trade-offs, and request for the board on a single page.",
    template: `Board meeting · [date]     Sponsor · [name]

Decision requested
By [date], approve / decline [specific action] so that [outcome].

Why this matters now
[Which operating priority is at stake? What happens if we wait?]

Evidence
[Metric] moved from [baseline] to [result] across [sample] over [period].
The main uncertainty is [limitation]. We will test it by [date].
A user experienced [specific example of improvement or failure].

Options
A. Continue current process — [cost and consequence].
B. Limited rollout — [cost, team, and boundaries].
C. Wider rollout — [incremental benefit and downside].

Recommendation
Choose [option] because [reason]. Cap spending at [amount].
Pause if [observable condition]. [Owner] can stop the rollout.

Next review
[Name] will report [measures] to [audience] on [date].`,
    next: "value"
  },
  {
    id: "readiness", title: "AI pilot readiness check",
    type: "Tool", topic: "operations",
    description: "Check for missing owners, evidence, and safeguards before starting a pilot.",
    next: "intake"
  },
  {
    id: "value", title: "AI pilot value calculator",
    type: "Tool", topic: "value",
    description: "Estimate the time a pilot could free up, subtract running costs, and check its break-even point.",
    next: "measurement"
  },
  {
    id: "maturity", title: "AI maturity assessment",
    type: "Tool", topic: "strategy",
    description: "Answer ten questions about your AI program and get a personalized 90-day plan. Your answers stay in this browser.",
    next: "first-90-days"
  },
  {
    id: "intake", title: "AI use case intake form",
    type: "Template", topic: "governance",
    description: "Gather the context a reviewer needs to assess a proposed AI workflow.",
    template: `Proposal · [working title]     Submitted · [date]
Business owner · [name]     Technical lead · [name]

Purpose
[Who does what today? What should change? What is out of scope?]
Current volume · [cases per month]    Baseline · [measure]

Scope and consequences
[Who might be affected, including people who never use the tool?]
[What inputs, data sources, and permissions are needed?]
[Which provider and version will process or retain those inputs?]
[What can the system recommend, change, send, or approve?]

Controls
The most consequential plausible error is [example].
[Name] checks [evidence] before [action].
To stop the workflow, [person] will [steps]. Fallback · [process].

Evaluation
Test cases · [normal, difficult, and out-of-scope examples]
Minimum acceptable performance · [metric and threshold]
Stop condition · [event or threshold]

Review record
Reviewers · [names]    Decision · [hold / revise / proceed]
Conditions · [limits]    Revisit on · [date or change]`,
    next: "governance-framework"
  },
  {
    id: "pilot-plan", title: "A testable AI pilot plan",
    type: "Template", topic: "strategy",
    description: "Write a pilot hypothesis, pick a comparison group, and set a stop condition before work starts.",
    template: `Pilot · [name]    Window · [start to end]    Owner · [name]

Hypothesis
For [users], changing [step] will improve [metric] from [baseline] to [target] without worsening [quality measure].

Test design
Current process · [steps, effort, cost]
Proposed process · [changed steps and review points]
Comparison · [how cases will be assigned and matched]
Coverage · [volume, edge cases, exclusions, languages]
Data, permissions, and approvals · [details]

Decision rules
Expand if [target and quality floor are met] by [date].
Revise if [specific ambiguous outcome].
Stop immediately if [trigger]. [Owner] restores [fallback].

Resources
Time · [staff hours]    Direct cost cap · [amount]
Support owner · [name]    Reporting cadence · [frequency]

Results
Observed change · [estimate and uncertainty]
Unexpected failures · [examples and impact]
Next decision · [expand / revise / stop]    Decided by · [name]`,
    next: "readiness"
  },
  {
    id: "measurement", title: "From hours saved to measurable value",
    type: "Playbook", topic: "value",
    description: "Distinguish available capacity from realized savings and track where the time actually goes.",
    sections: [
      ["Measure the entire job",
        "Follow a comparable batch of cases through completion before and during the pilot. Capture preparation, tool use, review, corrections, and rework. Track the same quality measure for both groups. Look at the slowest cases as well as the average."],
      ["Track the destination of freed time",
        "Suppose a team frees 40 hours a month. Ask the manager to identify the work that fills those hours. Fewer overdue tickets, faster follow-up, and less overtime are different outcomes. Pick the measure that matches the plan.",
        "Keep a separate record for actual changes in spending. If overtime falls, verify that change against payroll. If the queue shrinks, report the service improvement. Counting both against the same hours can overstate the result."],
      ["Include ongoing effort",
        "List software, infrastructure, evaluation, human review, training, and incident response. Decide which costs grow with volume and which are fixed. Include a lower-adoption scenario before committing to a longer contract."],
      ["Review after the novelty wears off",
        "Repeat the comparison after a full work cycle. Ask the business owner to sign off on the realized change. Share the sample size, case mix, observed trade-offs, and what the team still cannot explain."]
    ],
    next: "value"
  },
  {
    id: "adoption", title: "Roll out a new AI workflow to one team",
    type: "Playbook", topic: "people",
    description: "Design a small rollout around real work, with hands-on practice and a way to report problems.",
    sections: [
      ["Start with one recurring task",
        "Pick a task the team performs often enough to recognize improvement. Invite a frequent user and a skeptic to demonstrate how they do it. Record variations, handoffs, and the unusual cases that require judgment."],
      ["Practice a clean case and a failure",
        "Give the group an approved example. Ask each person to try the task, inspect the output, and explain what they would change. Repeat with a deliberately flawed answer. Have everyone practice rejecting it and returning to the previous workflow."],
      ["Support the first week",
        "Keep the old process available. Name a person on each shift who can answer questions. Provide a short form for reporting the task, expected result, observed issue, and consequence without pasting sensitive inputs."],
      ["Decide whether to expand",
        "Review a sample of completed work together. Compare quality, effort, and repeat usage among people who had suitable cases. If usage falls, talk to people who stopped. Fix the biggest point of friction before inviting the next team."]
    ],
    next: "training"
  },
  {
    id: "training", title: "Team workshop agenda",
    type: "Template", topic: "people",
    description: "Run a 45-minute working session on how to use, check, and challenge AI output.",
    template: `Workshop · [team and task]    Facilitator · [name]
Materials · [approved tool, synthetic case, reference, flawed output]

0–5 min · Set boundaries
Explain [allowed inputs], [prohibited uses], and [who owns the result].

5–15 min · Demonstrate the task
Show the current method and agree on three signs of a good result.
1. [criterion]
2. [criterion]
3. [criterion]

15–25 min · Try it in pairs
One person drafts. One checks the result against the reference.
Switch roles. Capture [one useful change] and [one open question].

25–35 min · Find the fault
Review a flawed output. Locate the error, explain its consequence, and practice [fallback or escalation].

35–45 min · Agree on next steps
Participants will try [task] by [date].
Report issues through [channel]. Follow-up led by [name].
We will check [quality measure] and [time measure] on [date].`,
    next: "adoption"
  },
  {
    id: "evaluation", title: "Build a repeatable AI evaluation set",
    type: "Framework", topic: "operations",
    description: "Turn everyday examples and known failures into a repeatable test for each new release.",
    sections: [
      ["Collect cases by consequence",
        "Start with examples of common work. Add troublesome inputs, missing information, and requests the system should decline or escalate. Use approved, de-identified or synthetic examples. Give each case an ID and explain why it matters."],
      ["Write the scoring guide",
        "Define what a reviewer can observe. For a summary, ask whether every amount matches the source, whether the deadline is present, and whether an unsupported promise appears. Treat a critical error separately from preferences about tone."],
      ["Calibrate the reviewers",
        "Ask two people to score the same small sample independently. Discuss disagreements and revise vague criteria. Keep a separate set of unseen cases for the final comparison. Freeze the test inputs before comparing versions."],
      ["Keep a release record",
        "Store the version, configuration, test set, reviewer, and results together. Compare each category against the previous release. Investigate new critical errors even if the average improves. Add a case for each new failure found in live work."]
    ],
    next: "readiness"
  }
];
// Each selection pairs an article with a video and a hands-on guide.
// The homepage features the first pair. Source IDs double as stable bookmark keys.
const author = "Balamurugan Balakreshnan";
const profiles = {
  Medium: "https://medium.com/@balabala76",
  Substack: "https://substack.com/@balamuruganbalakreshnan",
  YouTube: "https://www.youtube.com/@balakreshnan"
};
function mediumArticle(slug, topic, minutes, title, description, guide) {
  return { id: "medium-" + slug.split("-").pop(), source: "Medium", type: "Article",
    url: "https://balabala76.medium.com/" + slug, topic, minutes, title, description, guide };
}
function article(slug, title, description) {
  return { id: slug, type: "Article", source: "Substack", title, description,
    url: "https://balamuruganbalakreshnan.substack.com/p/" + slug };
}
function video(id, duration, title, description) {
  return { id, type: "Video", source: "YouTube", duration, title, description,
    url: "https://www.youtube.com/watch?v=" + id };
}

// Use the author's public Medium links so each story opens at its publication.
const centerOfExcellence = mediumArticle(
  "building-an-ai-center-of-excellence-coe-a-strategic-framework-for-enterprise-transformation-e5e0aac3d4e0",
  "leadership", 5, "Building an AI Center of Excellence (CoE)",
  "Define the CoE’s role in leadership, technology, talent, and governance. A predictive maintenance example shows how the four areas work together.",
  "first-90-days"
);
const furtherReading = [
  mediumArticle("ai-agents-governance-framework-for-cio-cto-4230f66a17f8",
    "governance", 3, "AI agent governance for CIOs and CTOs",
    "Balamurugan Balakreshnan and Nayan Paul outline how an agent CoE can assign responsibility for data, costs, monitoring, and alerts.",
    "governance-framework"),
  mediumArticle("small-teams-big-impact-reimagining-enterprise-ai-delivery-edf703c5855b",
    "people", 2, "How small teams deliver enterprise AI",
    "See how a small team can own an AI project from the first business decision through rollout, with security and governance specialists involved from the start.",
    "adoption"),
  mediumArticle("gen-ai-data-strategy-641288a5b7d7",
    "strategy", 7, "Gen AI data strategy",
    "Decide how to store, retrieve, and govern the documents your teams use for retrieval-augmented generation (RAG) and fine-tuning.",
    "intake"),
  mediumArticle("agentic-ai-in-the-real-world-8-hard-won-lessons-for-production-success-0b5f55373407",
    "operations", 3, "Eight lessons from taking AI agents into production",
    "Before a pilot, decide where an agent adds value, where a fixed rule works better, and how small the first release can be.",
    "readiness"),
  mediumArticle("ai-factories-fuel-enterprise-grade-intelligence-systems-5fa01d592729",
    "strategy", 5, "How AI factories support enterprise applications",
    "Separate the infrastructure needed to train models, run them, and generate software before deciding what belongs on a shared platform.",
    "prioritizer")
];
const selections = [
  {
    topic: centerOfExcellence.topic, guide: centerOfExcellence.guide,
    question: "What should an AI Center of Excellence own?",
    prompt: "Which decisions belong with a central AI team, and which should stay with the business units that use its tools?",
    read: centerOfExcellence,
    watch: video("ian3puXz5tY", "5:39", "The Chief AI Officer’s playbook for scaling with a Center of Excellence",
      "Explore how a Chief AI Officer can use an AI CoE to help business units share expertise and adopt AI.")
  },
  {
    topic: "leadership", guide: "pilot-plan",
    question: "When can an AI agent send a quote?",
    prompt: "A sales rep can confirm a customer, accept a price, or approve an email. How does your system tell those three decisions apart?",
    read: article("designing-multi-agent-workflows-around",
      "Designing multi-agent workflows around human decisions",
      "Map the decisions in a sales conversation and specify what each answer lets the application do."),
    watch: video("MRBsfYkVuXA", "6:18", "From AI agents to business applications",
      "Follow a sales quote through specialized agents, from account lookup to a person’s final approval.")
  },
  {
    topic: "governance", guide: "governance-framework",
    question: "Who owns an agent after launch?",
    prompt: "Pick a live agent. If it uses the wrong data, who receives the alert, who can pause it, and who decides when it can resume?",
    read: article("agentic-ai-governance-framework-for",
      "A governance framework for AI agents",
      "Trace responsibility across the applications people use, the agents behind them, and the data those agents rely on."),
    watch: video("jPfXsE_Ms9s", "4:51", "How to scale agentic AI across the enterprise",
      "See where access controls, monitoring, and oversight fit as more business applications start using agents.")
  },
  {
    topic: "people", guide: "adoption",
    question: "How should proposal teams divide the work?",
    prompt: "Take one recent request for proposals. Which steps could agents prepare, and which commitments still need a specialist’s judgment?",
    read: article("transforming-professional-services",
      "Transforming professional services in the age of agentic AI",
      "Consider how consulting teams might change staffing and handoffs when agents help with planning, design, and delivery."),
    watch: video("3jhsIK7Wz4k", "5:16", "RFP Studio demo with NVIDIA models and Microsoft IQ",
      "See how a team can inspect the contributions of different agents, elapsed time, and token use while processing an RFP.")
  },
  {
    topic: "strategy", guide: "prioritizer",
    question: "Which AI capabilities should teams share?",
    prompt: "Compare two projects that need the same infrastructure. What could a central platform provide, and what should each business team own?",
    read: article("intelligence-with-ai-factory-enterprise",
      "Intelligence with AI Factory — Enterprise AI",
      "Explore how a shared AI platform can support both existing business processes and new product features."),
    watch: video("Up5h-v792XE", "6:16", "Inside the AI factory at production scale",
      "Look behind an NVIDIA deployment at the work involved in managing compute, running models, and tracking performance.")
  },
  {
    topic: "operations", guide: "evaluation",
    question: "How do you know an agent improved?",
    prompt: "Choose a failure from last week. Can your team reproduce it, test a fix, and show that the change preserved what already worked?",
    read: article("building-self-improving-ai-agents",
      "Building self-improving AI agents with NVIDIA NeMo",
      "Connect production feedback, training data, and tests that examine the sequence of actions an agent took."),
    watch: video("P7ZXtvPnq0Y", "4:58", "From models to enterprise AI agents",
      "Walk through the NeMo tools for connecting agents to applications, testing behavior, and monitoring deployments.")
  },
  {
    topic: "people", guide: "training",
    question: "What can a robot learn from a factory team?",
    prompt: "Ask an operator to describe a task and the exceptions that change how they do it. Which variations would the team need to model in simulation?",
    read: article("future-of-manufacturing-new-ai-skilled",
      "The future of manufacturing with humanoids and humans",
      "Explore how supervision, training, and job responsibilities might change on a factory floor shared with robots."),
    watch: video("QiuINokuuGI", "4:07", "How factory robots learn from human demonstrations",
      "Follow a physical AI project from a factory worker’s demonstration through training and simulation to a working robot.")
  }
];

const media = selections.flatMap(({topic, read, watch}) =>
  [read, watch].map(item => ({ ...item, topic }))
);
const resources = [...library, ...media, ...furtherReading];
