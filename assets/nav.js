// Shared side nav so every page stays in sync. Edit links here.
// Paths are from the site root; ROOT (worked out from where this script lives, in assets/) makes them work from pages in subfolders too.
const ROOT = new URL("..", document.currentScript.src).href;
const NAV = [
  // label (shown in caps inside [ ]) and page
  { label: "projects", href: "projects.html" },
  { label: "tangents", href: "tangents.html" },
  { label: "tidbits", href: "tidbits.html" },
  { label: "buildings", href: "buildings.html" },
  { label: "good stuff", href: "good-stuff.html" },
  { label: "say hi", href: "#say-hi", popup: true }, // opens a small pop-up instead of a page
];

// While pages are being built, every link to a page on this site (nav and
// in-text links) goes to under-construction.html instead. Set to false when
// the real pages are ready, or list finished pages in READY to let them through.
const UNDER_CONSTRUCTION = true;
const READY = ["index.html", "projects.html", "projects/daily-due/index.html", "projects/senior-design-elective/index.html", "tangents.html", "tangents/pnns/index.html"];

const SOCIALS = [
  {
    label: "github",
    href: "https://github.com/wiphilow",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.27 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  },
  {
    label: "spotify",
    href: "https://open.spotify.com/user/pphilo20",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.5 17.31a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 1 1-.33-1.46c4.57-1.04 8.5-.6 11.66 1.34.36.22.47.68.25 1.03Zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 0 1-.55-1.8c4.36-1.32 9.78-.68 13.5 1.6.44.27.58.85.31 1.29Zm.13-3.4C15.23 8.34 8.85 8.13 5.16 9.25a1.13 1.13 0 1 1-.65-2.16c4.23-1.28 11.28-1.04 15.73 1.6a1.13 1.13 0 0 1-1.15 1.95Z"/></svg>',
  },
  {
    label: "linkedin",
    href: "https://www.linkedin.com/in/philo-katzman/",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>',
  },
];



(function () {
  const nav = document.querySelector("[data-nav]");
  if (nav) {
    nav.className = "side-nav";
    const HOME = '<svg class="home-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>';
    nav.innerHTML =
      `<div class="nav-item">[<a class="home-link" href="${ROOT}index.html" aria-label="Home">${HOME}</a>]</div>` +
      NAV.map(
        (l) => `<div class="nav-item">[<a class="obi-link" href="${l.popup ? l.href : ROOT + l.href}"${l.popup ? ' data-say-hi aria-haspopup="dialog"' : ""}>${l.label}</a>]</div>`
      ).join("") +
      `<div class="socials">${SOCIALS.map(
        (s) => `<a href="${s.href}" target="_blank" rel="noopener noreferrer" aria-label="${s.label}">${s.svg}</a>`
      ).join("")}</div>`;
    // Sit right under the page's main heading (matters on phones; desktop floats it right)
    const h1 = document.querySelector("main h1");
    if (h1) h1.after(nav);
  }

  // Say hi: a small pop-up over the current page
  let hi = null;
  function openHi(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!hi) {
      hi = document.createElement("dialog");
      hi.className = "say-hi";
      hi.setAttribute("aria-labelledby", "say-hi-title");
      hi.innerHTML =
        '<button class="say-hi-close" type="button" aria-label="Close">&times;</button>' +
        '<p id="say-hi-title" tabindex="-1" autofocus>Reach out at [myfirstname].h.katzman@gmail.com</p>';
      document.body.append(hi);
      hi.querySelector(".say-hi-close").onclick = () => hi.close();
      // no backdrop: the page stays as it is; click anywhere else or press Esc to close
      document.addEventListener("click", (ev) => { if (hi.open && !hi.contains(ev.target)) hi.close(); });
      document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && hi.open) hi.close(); });
    }
    if (hi.open) { hi.close(); return; }
    // sit just under the say hi link, lined up with the right-hand side
    const link = document.querySelector("[data-say-hi]");
    const r = link.getBoundingClientRect();
    hi.style.top = r.bottom + window.scrollY + 10 + "px";
    const vw = document.documentElement.clientWidth;
    hi.style.left = "auto";
    hi.style.right = Math.max(16, vw - r.right - 4) + "px";
    hi.show();
    // on narrow screens, keep it on screen instead of running off the left edge
    if (hi.getBoundingClientRect().left < 16) { hi.style.left = "16px"; hi.style.right = "16px"; }
  }
  document.querySelectorAll("[data-say-hi]").forEach((a) => a.addEventListener("click", openHi));
  if (location.hash === "#say-hi") openHi(new Event("x"));

  if (UNDER_CONSTRUCTION) {
    document.querySelectorAll('a[href$=".html"]').forEach((a) => {
      if (!a.href.startsWith(ROOT)) return;           // links off this site
      const page = a.href.slice(ROOT.length);          // e.g. "projects/daily-due/index.html"
      if (READY.includes(page)) return;
      a.href = ROOT + "under-construction.html";
    });
  }

})();
