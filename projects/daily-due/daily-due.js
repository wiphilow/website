// The Daily Due page: a small working model of the app and its printer.
// All goals and Dues here are made-up samples. Edit them just below.
(function () {
  const GOALS = [
    { name: "Run a 10k", color: "#0b8043", period: "week" },
    { name: "Cook real food", color: "#f4511e", period: "week", target: 5 },
    { name: "Read more", color: "#039be5", period: "month", target: 12 },
  ];
  const TODAY_DUES = [
    ["Run a 10k", "run 2 miles"],
    ["Run a 10k", "stretch (for once)"],
    ["Cook real food", "something that isn't eggs"],
    ["Read more", "10 pages, no phone"],
  ];
  const OTHER_DUES = [
    ["Run a 10k", "run 3 miles"], ["Cook real food", "eggs"], ["Read more", "one chapter"],
    ["Cook real food", "eggs again"], ["Run a 10k", "slow mile"], ["Read more", "20 pages"], ["Cook real food", "soup"],
  ];

  const $ = (s) => document.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (tag === "button") n.type = "button";
    return n;
  };

  // ---- dates (local, compared as YYYY-MM-DD) ----
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const monday = (d) => add(d, -((d.getDay() + 6) % 7));
  const fmt = (d, o) => d.toLocaleDateString("en-US", o);
  const now = new Date();
  const today = add(now, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // ---- sample data ----
  const dues = [];
  for (let i = -45; i <= 20; i++) {
    const date = key(add(today, i));
    if (i === 0) TODAY_DUES.forEach(([goal, text]) => dues.push({ date, goal, text, done: false }));
    else for (let j = 0; j < Math.abs(i * 5) % 3 + (i % 4 ? 0 : 1); j++) {
      const [goal, text] = OTHER_DUES[Math.abs(i * 3 + j) % OTHER_DUES.length];
      dues.push({ date, goal, text, done: i < 0 });
    }
  }
  const color = (name) => GOALS.find((g) => g.name === name).color;
  const on = (date) => dues.filter((d) => d.date === key(date));
  function range(goal) {
    return goal.period === "week"
      ? [key(monday(today)), key(add(monday(today), 6))]
      : [key(monthStart), key(new Date(today.getFullYear(), today.getMonth() + 1, 0))];
  }
  const inPeriod = (goal) => {
    const [a, b] = range(goal);
    return dues.filter((d) => d.goal === goal.name && d.date >= a && d.date <= b);
  };
  const count = (goal) => inPeriod(goal).filter((d) => d.done && d.date <= key(today)).length;
  // Two of today's Dues finish the running goal, whatever day you visit.
  GOALS[0].target = count(GOALS[0]) + 2;

  let viewed = today;
  let tab = "receipt";
  let printLabel = ["Print now", ""];
  let printing = false;
  let timer;
  const activity = [];
  const log = (t) => { activity.unshift(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + "  " + t); activity.length = Math.min(activity.length, 4); };

  // ---- phone ----
  const view = $("[data-view]");
  const bySection = (list) => GOALS.map((g) => [g, list.filter((d) => d.goal === g.name)]).filter(([, l]) => l.length);
  const orderNo = (d) => "Order #" + pad(Math.max(1, Math.round((d - new Date(2026, 9, 10)) / 864e5) + 1), 7);
  const dateLine = (d) => `Date: ${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;

  function header(text, showToday) {
    const h = el("div", "head");
    h.append(el("span", "", text));
    if (showToday) {
      const b = el("button", "", "Today");
      b.disabled = key(viewed) === key(today);
      b.onclick = () => { viewed = today; render(); };
      h.append(b);
    }
    return h;
  }

  function receiptView() {
    view.append(header(fmt(viewed, { weekday: "long", month: "long", day: "numeric" }), true));
    const week = el("div", "week");
    for (let i = 0; i < 7; i++) {
      const d = add(monday(viewed), i);
      const b = el("button");
      if (on(d).length) b.classList.add("dot");
      if (key(d) === key(today)) b.classList.add("now");
      if (key(d) === key(viewed)) b.classList.add("on");
      b.setAttribute("aria-label", fmt(d, { weekday: "long", month: "long", day: "numeric" }));
      b.append(el("small", "", "MTWTFSS"[i]), String(d.getDate()), el("i"));
      b.onclick = () => { viewed = d; disarm(); render(); };
      week.append(b);
    }
    const card = el("div", "card");
    card.append(el("h4", "", "The Daily Due"), el("div", "no", orderNo(viewed)), el("div", "dbl"),
      el("div", "", "User: you"), el("div", "", dateLine(viewed)), el("div", "dbl"));
    bySection(on(viewed)).forEach(([g, list]) => {
      card.append(el("div", "goal", g.name));
      list.forEach((d) => card.append(holdable(d)));
    });
    card.append(Object.assign(el("div", "dbl"), { style: "margin-top:16px" }));
    const row = el("div", "print");
    const p = el("button", printLabel[1], printLabel[0]);
    p.dataset.print = "";
    p.disabled = printing;
    p.onclick = printTapped;
    row.append(p);
    view.append(week, card, row);
  }

  // Press and hold for 0.35s, the app's own timing.
  function holdable(due) {
    const b = el("button", "due" + (due.done ? " done" : ""));
    b.append(el("span", "", "· " + due.text));
    b.setAttribute("aria-pressed", due.done);
    b.setAttribute("aria-label", due.text + ", press and hold to check off");
    let t;
    const stop = () => { clearTimeout(t); b.classList.remove("holding"); };
    b.onpointerdown = (e) => {
      if (e.button) return;
      b.classList.add("holding");
      t = setTimeout(() => toggle(due), 350);
    };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
    b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); toggle(due, true); }
    };
    return b;
  }

  function toggle(due, refocus) {
    const goal = GOALS.find((g) => g.name === due.goal);
    const before = count(goal);
    due.done = !due.done;
    const index = on(viewed).length ? [...view.querySelectorAll(".due")].findIndex((n) => n === document.activeElement) : -1;
    render();
    if (refocus && index >= 0) view.querySelectorAll(".due")[index].focus();
    if (before < goal.target && count(goal) >= goal.target) celebrate(goal);
  }

  function goalsView() {
    view.append(header("Goals"));
    [["week", "Weekly"], ["month", "Monthly"]].forEach(([period, title]) => {
      view.append(el("div", "period", title));
      GOALS.filter((g) => g.period === period).forEach((g) => {
        const c = count(g);
        const card = el("div", "goalcard");
        card.style.setProperty("--c", g.color);
        const body = el("div"), p = el("p", "", g.name), bar = el("div", "bar"), fill = el("i");
        p.append(el("small", "", `${c} of ${g.target} · ${period === "week" ? "wk" : "mo"}`));
        fill.style.width = Math.min(100, (c / g.target) * 100) + "%";
        bar.append(fill);
        body.append(p, bar);
        card.append(body, el("b", "", inPeriod(g).filter((d) => !d.done).length));
        view.append(card);
      });
    });
  }

  function calendarView() {
    view.append(header(fmt(today, { month: "long", year: "numeric" })));
    const grid = el("div", "month");
    "MTWTFSS".split("").forEach((l) => grid.append(el("span", "", l)));
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    for (let d = monday(monthStart); d <= end || d.getDay() !== 1; d = add(d, 1)) {
      const day = d, b = el("button"), list = on(day);
      if (day.getMonth() !== today.getMonth()) b.classList.add("out");
      if (key(day) === key(today)) b.classList.add("now");
      b.setAttribute("aria-label", `${fmt(day, { month: "long", day: "numeric" })}, ${list.length} entries`);
      b.append(el("em", "", day.getDate()));
      list.slice(0, 3).forEach((x) => {
        const c = el("span", "chip" + (x.done ? " done" : ""), x.text);
        c.style.setProperty("--c", color(x.goal));
        b.append(c);
      });
      b.onclick = () => { viewed = day; tab = "receipt"; disarm(); render(); };
      grid.append(b);
    }
    const legend = el("div", "legend");
    GOALS.forEach((g) => {
      const s = el("span"), i = el("i");
      i.style.setProperty("--c", g.color);
      s.append(i, g.name);
      legend.append(s);
    });
    view.append(grid, legend);
  }

  function render() {
    const top = view.scrollTop, same = view.dataset.tab === tab;
    view.replaceChildren();
    ({ goals: goalsView, receipt: receiptView, calendar: calendarView })[tab]();
    view.dataset.tab = tab;
    view.scrollTop = same ? top : 0;
    document.querySelectorAll("[data-tab][type=button]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
    $("[data-fab]").hidden = tab === "goals";
  }
  document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));

  // ---- goal complete slip ----
  const slip = $("[data-slip]");
  let slipRun = 0;
  async function celebrate(goal) {
    const run = ++slipRun;
    const stars = "* * * * * * * * * *";
    slip.replaceChildren(el("div", "", stars), el("b", "", "GOAL COMPLETE"), el("strong", "", goal.name.toUpperCase()),
      el("div", "", `${goal.target} / ${goal.target} DUES`),
      el("div", "", goal.period === "week" ? "WEEK OF " + fmt(monday(today), { month: "short", day: "numeric" }).toUpperCase() : fmt(today, { month: "long", year: "numeric" }).toUpperCase()),
      el("div", "", stars), el("div", "", "THANK YOU, COME AGAIN"));
    slip.hidden = false;
    $("[data-live]").textContent = `Goal complete: ${goal.name}`;
    const frames = [{ transform: "translateY(-100%)" }, { transform: "none" }];
    if (!calm) await slip.animate(frames, { duration: 1100, easing: "steps(9)" }).finished;
    await Promise.race([wait(3500), new Promise((r) => (slip.onclick = r))]);
    if (run !== slipRun) return;
    if (!calm) await slip.animate(frames, { duration: 800, easing: "steps(9)", direction: "reverse" }).finished;
    if (run === slipRun) slip.hidden = true;
  }

  // ---- add a Due ----
  const sheet = $("[data-sheet]"), input = $("#due-text"), addBtn = $("[data-add]"), goalChips = $("[data-goal-chips]");
  let picked = null;
  const check = () => (addBtn.disabled = !picked || !input.value.trim());
  function closeSheet() { sheet.hidden = true; $("[data-fab]").focus({ preventScroll: true }); }
  GOALS.forEach((g) => {
    const b = el("button", "", g.name);
    b.style.setProperty("--c", g.color);
    b.setAttribute("aria-pressed", false);
    b.onclick = () => {
      picked = g.name;
      [...goalChips.children].forEach((c) => c.setAttribute("aria-pressed", c === b));
      input.focus({ preventScroll: true });
      check();
    };
    goalChips.append(b);
  });
  $("[data-fab]").onclick = () => {
    picked = null;
    input.value = "";
    [...goalChips.children].forEach((c) => c.setAttribute("aria-pressed", false));
    check();
    sheet.hidden = false;
    goalChips.firstChild.focus({ preventScroll: true });
  };
  $("[data-close]").onclick = closeSheet;
  sheet.onkeydown = (e) => { if (e.key === "Escape") closeSheet(); };
  input.oninput = check;
  sheet.onsubmit = (e) => {
    e.preventDefault();
    if (addBtn.disabled) return;
    dues.push({ date: key(viewed), goal: picked, text: input.value.trim(), done: false });
    log("Due added: " + input.value.trim());
    tab = "receipt";
    closeSheet();
    render();
  };

  // ---- paper ----
  // Same layout rules as the app: 42 columns, two of them margin.
  function paper(date, list, recap) {
    const p = el("div", "paper");
    const line = (text, cls) => p.append(el("div", cls, text));
    const rule = (c) => line(c.repeat(40), "r");
    p.append(el("b", "t", "The Daily Due"));
    line(orderNo(date), "c");
    rule("=");
    line("User: you");
    line(dateLine(date));
    rule("=");
    bySection(list).forEach(([g, l]) => {
      line("");
      line(g.name.toUpperCase(), "g");
      rule("-");
      l.forEach((d) => p.append(penLine(d.text)));
    });
    if (recap) {
      line("");
      rule("=");
      line("LAST WEEK", "g");
      rule("-");
      const bars = [52, 78, 40, 91, 63, 30, 12];
      const holder = el("div");
      holder.innerHTML = `<svg viewBox="0 0 280 112" role="img" aria-label="Sample bar chart of steps over seven days"><g fill="#222">${bars
        .map((h, i) => `<rect x="${i * 40 + 7}" y="${96 - h}" width="26" height="${h}"/><text x="${i * 40 + 20}" y="109" font-size="10" text-anchor="middle">${"MTWTFSS"[i]}</text>`)
        .join("")}</g></svg>`;
      line("Steps (7-day)", "c");
      p.append(holder);
    }
    line("");
    rule("=");
    return p;
  }

  function penLine(text) {
    const b = el("button", "item", "· " + text);
    b.setAttribute("aria-pressed", false);
    const wob = () => (Math.random() * 6 - 3).toFixed(1);
    b.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 ${10 + +wob()} Q30 ${10 + +wob()} 55 ${10 + +wob()} T100 ${10 + +wob()}"/></svg>`);
    b.onclick = () => b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    return b;
  }

  // ---- printer ----
  const slotWindow = $("[data-window]"), printer = $("[data-printer]"), tearBtn = $("[data-tear]");
  let current = null;

  async function print(date) {
    if (current) tear();
    const p = paper(date, on(date));
    current = p;
    slotWindow.replaceChildren(p);
    if (!calm) {
      printer.classList.add("busy");
      const lines = p.childElementCount;
      await p.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: lines * 125, easing: `steps(${lines * 2})` }).finished;
      printer.classList.remove("busy");
    }
    tearBtn.disabled = false;
    dragToTear(p);
  }

  const setPrint = (text, cls = "") => {
    printLabel = [text, cls];
    const b = view.querySelector("[data-print]");
    if (b) { b.textContent = text; b.className = cls; b.disabled = printing; }
  };
  function disarm() {
    if (printing) return;
    clearTimeout(timer);
    setPrint("Print now");
  }
  async function printTapped() {
    if (printing) return;
    clearTimeout(timer);
    if (printLabel[1] !== "armed") {
      setPrint(`Tap again to print ${viewed.getMonth() + 1}/${viewed.getDate()}`, "armed");
      timer = setTimeout(disarm, 4000);
      return;
    }
    printing = true;
    const date = viewed;
    setPrint("Preparing receipt…", "busy");
    await wait(500);
    setPrint("Printing…", "busy");
    if (innerWidth <= 800) $(".tear").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "end" });
    await print(date);
    printing = false;
    log("Receipt printed");
    setPrint("Printed", "ok");
    $("[data-live]").textContent = "Receipt printed";
    timer = setTimeout(disarm, 3000);
  }

  function tear(from = 0) {
    const p = current;
    if (!p) return;
    current = null;
    tearBtn.disabled = true;
    const ghost = p.cloneNode(true), box = p.getBoundingClientRect();
    p.remove();
    p.style.transform = "";
    p.onpointerdown = null;
    p.classList.remove("grab");
    p.classList.add("torn");
    drop(p, true);
    if (calm) return;
    ghost.classList.add("torn");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    ghost.style.cssText = `position:fixed;z-index:20;left:${box.left}px;top:${box.top}px;pointer-events:none;transform:none`;
    document.body.append(ghost);
    ghost.animate([
      { transform: "none", opacity: 1 },
      { transform: "translateY(-46px) rotate(-5deg)", opacity: 1, offset: 0.3, easing: "ease-in" },
      { transform: `translate(40px, ${innerHeight}px) rotate(16deg)`, opacity: 1 },
    ], { duration: 1000, easing: "ease-out" }).onfinish = () => ghost.remove();
  }
  tearBtn.onclick = () => tear();

  // With a mouse you can also just pull the receipt off.
  function dragToTear(p) {
    p.classList.add("grab");
    p.onpointerdown = (e) => {
      if (e.pointerType === "touch" || e.button) return;
      const y = e.clientY;
      const move = (m) => (p.style.transform = `translateY(${Math.min(0, (m.clientY - y) * 0.5)}px) rotate(${Math.max(-2, (m.clientY - y) / 60)}deg)`);
      const up = (m) => {
        removeEventListener("pointermove", move);
        removeEventListener("pointerup", up);
        if (current === p && m.clientY - y < -60) tear();
        else p.style.transform = "";
      };
      addEventListener("pointermove", move);
      addEventListener("pointerup", up);
    };
  }

  // ---- spike ----
  // Receipts drop onto a kitchen order spike as you scroll past it.
  const spike = $("[data-spike]"), spikeScroll = $("[data-spike-scroll]"), needleFront = $("[data-needle-front]");
  const BASE = 470, FIRST = 88, STEP = 11, TIP = 18;   // px inside .spike
  const stack = [];                                     // bottom -> top
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  function impale(p, always) {
    const w = el("div", "on-spike");
    p.classList.add("torn");
    p.setAttribute("aria-hidden", "true");
    w.style.setProperty("--r", `${(rand() * 26 - 13).toFixed(1)}deg`);
    w.style.setProperty("--x", `${(rand() * 18 - 9).toFixed(1)}px`);
    w.append(p);
    spike.append(w);
    stack.push({ w, always });
  }
  function layoutSpike(progress) {
    const base = stack.filter((s) => !s.always).length;
    const showBase = Math.round(progress * base);
    let n = 0, seen = 0;
    for (const s of stack) {
      const on = s.always || seen++ < showBase;
      s.w.classList.toggle("off", !on);
      s.w.style.zIndex = 2 + n;
      s.w.style.top = `${BASE - FIRST - (on ? n : n) * STEP}px`;
      if (on) n++;
    }
    const topHole = BASE - FIRST - Math.max(0, n - 1) * STEP;
    needleFront.style.height = `${Math.max(0, topHole - TIP)}px`;
    needleFront.style.zIndex = 3 + n;
  }
  function spikeProgress() {
    if (calm) return 1;
    // fills as the spike travels from the bottom of the screen up to about a third of the way down
    const r = spikeScroll.getBoundingClientRect();
    return Math.max(0, Math.min(1, (innerHeight - r.top - 80) / (innerHeight * 0.62)));
  }
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; layoutSpike(spikeProgress()); });
  }, { passive: true });
  addEventListener("resize", () => layoutSpike(spikeProgress()));
  function drop(p) { impale(p, true); layoutSpike(spikeProgress()); }

  const sample = (...n) => n.map((i) => { const [goal, text] = OTHER_DUES[i % OTHER_DUES.length]; return { goal, text }; });
  for (let k = 16; k >= 1; k--) impale(paper(add(today, -k), sample(k, k + 3, k + 5).slice(0, 2 + (k % 2))), false);
  layoutSpike(spikeProgress());


  // ---- "Try the demo!" arrow: from the end of the lede, around the motivation text, into the instructions box ----
  (function longArrow() {
    const main = $("main"), svg = $("[data-long-arrow]"), note = $("[data-long-note]");
    const lede = $(".lede"), story = $(".motivation"), box = $(".how-to");
    const lineEl = svg.querySelector(".la-line"), headEl = svg.querySelector(".la-head");
    function endOfLede() {
      const walker = document.createTreeWalker(lede, NodeFilter.SHOW_TEXT);
      let last = null; while (walker.nextNode()) if (walker.currentNode.textContent.trim()) last = walker.currentNode;
      const r = document.createRange(); const len = last.textContent.trimEnd().length;
      r.setStart(last, len - 1); r.setEnd(last, len);
      return r.getBoundingClientRect();
    }
    function draw() {
      const m = main.getBoundingClientRect(), s = story.getBoundingClientRect(), b = box.getBoundingClientRect(), e = endOfLede();
      const gutter = s.right + 26;
      const room = document.documentElement.clientWidth - (gutter + 12);   // space right of the long stretch
      const fits = innerWidth > 800 && room >= 62;
      document.body.classList.toggle("long-arrow-on", fits);
      if (!fits) return;
      const X = (x) => x - m.left, Y = (y) => y - m.top;
      const S = [X(e.right) + 8, Y(e.top + e.height * 0.55)];
      const G = X(gutter);
      const E = [X(b.left + b.width * 0.62), Y(b.top) + 3];
      lineEl.setAttribute("d",
        `M${S[0]} ${S[1]} C${G - 10} ${S[1] - 6} ${G} ${S[1] + 10} ${G} ${S[1] + 60} ` +
        `L${G + 2} ${E[1] - 110} C${G + 4} ${E[1] - 40} ${E[0] + 40} ${E[1] - 70} ${E[0]} ${E[1]}`);
      headEl.setAttribute("d", `M${E[0] - 7} ${E[1] - 11} L${E[0]} ${E[1]} L${E[0] + 6} ${E[1] - 12}`);
      // the note sits beside the long vertical stretch, halfway down; two lines if the margin is narrow
      note.classList.toggle("stacked", room < 120);
      note.style.left = `${G + 12}px`;
      note.style.top = `${(S[1] + E[1] - 110) / 2 - 16}px`;
    }
    draw();
    addEventListener("resize", draw);
    if (document.fonts) document.fonts.ready.then(draw);
    new ResizeObserver(draw).observe($(".stage"));
  })();

  // ---- go ----
  $("[data-clock]").textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ .M/, "");
  render();
  // The first receipt prints itself once the printer is on screen.
  new IntersectionObserver((entries, seen) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    if (printing || current) return;
    clearTimeout(timer);
    printing = true;
    setPrint("Printing…", "busy");
    print(today).then(() => { printing = false; disarm(); });
  }).observe(printer);
})();
