// Every answer has the same weight. Each domain supplies different next steps
// for early, developing and established practices.
const dimensions = [
  {
    name:"Strategy", guide:"prioritizer",
    questions:[
      ["How are AI projects selected?", "Teams try ideas independently", "A sponsor picks pilots", "Teams use common criteria", "Leaders rebalance investments using results"],
      ["Who owns business outcomes?", "Ownership is unclear", "Some pilots have a sponsor", "Every project has an accountable owner", "Owners regularly defend funding against targets"]
    ],
    actions:[
      "Ask a business owner to rank three candidate workflows by impact, feasibility, and readiness. Commit to one pilot and a measurable outcome.",
      "Score every active pilot using the same criteria. Give each sponsor a date to expand, change, or stop the work.",
      "Compare your last funding decisions against realized value. Update one selection criterion that favored a weak project."
    ]
  },
  {
    name:"Governance", guide:"governance-framework",
    questions:[
      ["How does a new use case get approved?", "No defined review", "Case-by-case review", "Risk tiers set the required checks", "Reviewers audit exceptions and update rules"],
      ["What happens when an AI tool fails?", "Teams improvise", "Someone is named to respond", "Teams have a tested rollback plan", "Teams rehearse incidents and track fixes"]
    ],
    actions:[
      "List active AI tools and assign an owner to each. Pick one high-impact workflow and name who can pause it.",
      "Run one use case through a risk review. Rehearse a failure, record the handoffs, and agree on evidence for restarting.",
      "Audit a sample of recent approvals and incident drills. Revise one control where teams repeatedly need exceptions."
    ]
  },
  {
    name:"Data & evaluation", guide:"evaluation",
    questions:[
      ["How do teams verify data is fit for use?", "They use what is available", "An engineer checks it once", "Owners document access and quality checks", "Teams monitor quality and recheck access"],
      ["How do teams catch poor outputs?", "Users report problems", "Teams spot-check demos", "Releases run against a fixed test set", "Live failures become new regression tests"]
    ],
    actions:[
      "Choose ten examples from one workflow. Confirm permission to use them, record expected outcomes, and test the current system.",
      "Set a minimum quality threshold with a domain expert. Add difficult cases and compare every release with the same baseline.",
      "Sample recent production failures and turn the most costly ones into new test cases. Track how often each recurs."
    ]
  },
  {
    name:"People & adoption", guide:"adoption",
    questions:[
      ["How do employees learn to use AI?", "They teach themselves", "General training is available", "Teams practice on role-specific tasks", "Coaches update training from observed mistakes"],
      ["How is adoption understood?", "We have little visibility", "We count accounts or logins", "We track repeated use in a workflow", "Staff feedback and outcomes shape each rollout"]
    ],
    actions:[
      "Observe one team doing a recurring task. Invite two people to try a guided AI workflow and record where they need help.",
      "Run a practice session on difficult cases. Check repeated use and the number of corrections after two weeks.",
      "Compare two teams with different adoption patterns. Test a change to coaching or workflow design and measure the effect."
    ]
  },
  {
    name:"Value & ROI", guide:"measurement",
    questions:[
      ["What do you measure before a pilot?", "No starting measure", "An estimate of effort", "A baseline for cost, time, and quality", "Finance and operations agree on the baseline"],
      ["How are benefits checked after rollout?", "Anecdotal feedback", "Estimated time saved", "Observed outcomes net of costs", "Owners verify sustained gains against a comparison"]
    ],
    actions:[
      "Measure current volume, handling time, and rework for one process. Have the process owner sign off on the baseline.",
      "Compare a pilot team with a similar group. Subtract operating costs and check whether saved time turned into usable capacity.",
      "Revisit two funded deployments with finance. Compare sustained benefits with the investment case and adjust the next forecast."
    ]
  }
];

tools.maturity = function(root) {
  const key = "maturity-v1";
  const savedState = read(key, {});
  const total = dimensions.length * 2;
  let answers = Array.from({length:total}, (_, i) => {
    const answer = savedState.answers?.[i];
    return Number.isInteger(answer) && answer >= 0 && answer <= 3 ? answer : null;
  });
  const nextOpen = () => answers.findIndex(value => value === null);
  let step = nextOpen() === -1 ? (savedState.complete ? dimensions.length : dimensions.length - 1) : Math.floor(nextOpen()/2);

  function save() {
    storeLocal(key, {answers, complete:step === dimensions.length});
  }
  function move(index) {
    step = index;
    save();
    display();
    root.querySelector("h2").focus({preventScroll:true});
    root.scrollIntoView({block:"start"});
  }
  function display() {
    if (step === dimensions.length) return report();
    const {name, questions} = dimensions[step];
    root.innerHTML = `<form id="assessment">
      <div class="form-title"><span class="kicker">Step ${step+1} of ${dimensions.length}</span>
        <span>${icon("bookmark")} Saved in this browser</span></div>
      <progress aria-label="Assessment step" value="${step+1}" max="${dimensions.length}"></progress>
      <h2 tabindex="-1">${name}</h2>
      <p>Choose the closest match for what your organization does today.</p>
      ${questions.map(([question, ...options], q) => {
        const index = step * 2 + q;
        return `<fieldset><legend>${question}</legend>
          ${options.map((option, i)=>`<label><input type="radio" name="q${index}" value="${i}" required ${answers[index] === i ? "checked" : ""}>${option}</label>`).join("")}
        </fieldset>`;
      }).join("")}
      <div class="actions">
        ${step ? `<button class="button secondary" type="button" id="prior">${icon("back")} Back</button>` : ""}
        <button class="button" type="submit">${step === dimensions.length-1 ? "See my plan" : "Continue"} ${icon("right")}</button>
        <button class="link reset-assessment" type="button">Start over</button>
      </div>
    </form>`;
    const form = root.querySelector("form");
    form.onchange = event => {
      answers[Number(event.target.name.slice(1))] = Number(event.target.value);
      save();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const open = nextOpen();
      move(step === dimensions.length - 1 && open >= 0 ? Math.floor(open/2) : step + 1);
    };
    if (step) root.querySelector("#prior").onclick = () => move(step-1);
    root.querySelector(".reset-assessment").onclick = reset;
  }
  function reset() {
    if (confirm("Clear your saved assessment answers and start over?")) {
      answers = Array(total).fill(null);
      move(0);
    }
  }
  function report() {
    const scores = dimensions.map((domain,i) => ({...domain, score:answers[i*2]+answers[i*2+1]}));
    const percent = Math.round(100 * scores.reduce((sum,item)=>sum+item.score,0) / (total * 3));
    const levels = ["Exploring","Piloting","Scaling","Optimizing"];
    const level = levels[Math.min(3, Math.floor(percent / 25))];
    const sorted = scores.slice().sort((a,b)=>a.score-b.score);
    const plan = sorted.slice(0,3).map(({name,score,actions,guide},i)=>({
      name, guide, when:["Days 1–30","Days 31–60","Days 61–90"][i],
      action:actions[score < 2 ? 0 : score < 5 ? 1 : 2]
    }));
    const focus = sorted[0].score === sorted.at(-1).score ?
      "All five areas are even. Start with strategy to align the next three months." :
      `Your strongest area is ${sorted.at(-1).name}. Start with ${sorted[0].name} to address the largest gap.`;
    const method = "Each answer earns 0–3 points in the order shown. The score is the rounded percentage of 30 possible points. Stages begin at 0%, 25%, 50%, and 75%. This self-assessment uses no external benchmarks.";
    root.innerHTML = `<div id="maturity-report">
      <div class="report-top">
        <div class="score-ring" style="--score:${percent}%"><span>${percent}%</span></div>
        <div><div class="kicker">Your AI maturity</div><h2 tabindex="-1">${level}</h2><p>${focus}</p></div>
      </div>
      <div class="scores">${scores.map(({name,score})=>`<div><span>${name}</span>
        <progress aria-label="${name}" value="${score}" max="6"></progress> ${score}/6</div>`).join("")}</div>
      <details><summary>How the score works</summary><p>${method} The plan starts with the three lowest scores. Ties follow the question order.</p></details>
      <h2>Your 90-day plan</h2>
      ${plan.map(item=>`<section><div class="kicker">${item.when} · ${item.name}</div>
        <p>${item.action}</p><a class="link" href="#resource/${item.guide}">${byId(item.guide).title} ${icon("right")}</a>
      </section>`).join("")}
      <div class="actions"><button id="plan-download" class="button">${icon("download")} Download plan</button>
        <button id="edit-answers" class="button secondary">Review answers</button>
        <button class="link reset-assessment">Start over</button></div>
      <a href="#network/roundtables" class="link">Discuss your priorities at a roundtable ${icon("right")}</a>
    </div>`;
    root.querySelector("#plan-download").onclick = () => download("caio-90-day-plan.txt", [
      "CAIO Hub · AI maturity assessment", `${level} · ${percent}%`, focus,
      scores.map(item=>`${item.name} · ${item.score}/6`).join("\n"),
      method, "Your 90-day plan", ...plan.map(item=>[item.when+" · "+item.name,item.action,byId(item.guide).title,
        location.href.split("#")[0]+"#resource/"+item.guide].join("\n"))
    ].join("\n\n"));
    root.querySelector("#edit-answers").onclick = () => move(0);
    root.querySelector(".reset-assessment").onclick = reset;
  }
  display();
};
