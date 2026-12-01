/* Dashboard hub (option I layout): rail + hero cover + glyph chrome. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function ensureNav(menu) {
    if ($(".dash-nav", menu)) return;
    const nav = document.createElement("nav");
    nav.className = "dash-nav";
    nav.setAttribute("aria-label", "Hoofdmenu");
    nav.innerHTML = [
      ["games", "games", "Spellen"],
      ["star", "fav", "Favorieten"],
      ["calendar", "daily", "Vandaag"],
      ["settings", "settings", "Instellingen"],
    ]
      .map(
        ([glyph, id, label]) =>
          `<button type="button" data-dash="${id}">${window.ReneGlyphs.icon(glyph)}<span>${label}</span></button>`,
      )
      .join("");
    menu.prepend(nav);

    const mobile = document.createElement("nav");
    mobile.className = "dash-nav-mobile";
    mobile.setAttribute("aria-label", "Snelmenu");
    mobile.innerHTML = nav.innerHTML;
    menu.appendChild(mobile);

    const go = (id) => {
      $$(".dash-nav button, .dash-nav-mobile button", menu).forEach((b) =>
        b.classList.toggle("on", b.dataset.dash === id),
      );
      if (id === "settings") {
        $("#setBtn")?.click();
        return;
      }
      if (id === "fav") $("#menu .hm-tabs [data-tab='fav']")?.click();
      else if (id === "daily") $("#menu .hm-tabs [data-tab='daily']")?.click();
      else $("#menu .hm-tabs [data-tab='recent']")?.click();
      const target =
        id === "fav"
          ? $("#favoritesSection")
          : id === "daily"
            ? $("#dailySection")
            : $(".games", menu);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("[data-dash]");
      if (!b || !menu.contains(b)) return;
      go(b.dataset.dash);
    });
    go("games");
  }

  function paintChrome(cfg) {
    const G = window.ReneGlyphs;
    if (!G) return;
    const theme = $("#themeBtn");
    if (theme) {
      theme.classList.add("glyph-btn");
      theme.innerHTML = G.icon("theme");
    }
    const mute = $("#muteBtn");
    if (mute) {
      mute.classList.add("glyph-btn");
      mute.innerHTML = G.icon(G.soundFor(cfg || window.appCfg || {}));
    }
    const set = $("#setBtn");
    if (set) {
      set.classList.add("glyph-btn");
      set.innerHTML = G.icon("settings");
    }
    const map = [
      ["#statBtn", "stats", "Statistieken"],
      ["#trophyBtn", "trophy", "Trofeeën"],
      ["#scBtn", "pin", "Snelkoppelingen"],
      ["#fbBtn", "feedback", "Feedback"],
    ];
    for (const [sel, glyph, text] of map) {
      const el = $(sel);
      if (!el) continue;
      el.classList.add("glyph-btn");
      el.innerHTML = G.label(glyph, text);
    }
    const clear = $("#clearGameSearch");
    if (clear) clear.innerHTML = G.icon("close");
    const searchMark = $(".game-search > span[aria-hidden]");
    if (searchMark) searchMark.innerHTML = G.icon("search");
  }

  function markHero(menu) {
    const tiles = $$(
      ".games .tile:not([hidden])",
      menu,
    );
    tiles.forEach((t) => {
      t.classList.remove("hero");
      t.querySelector(".hero-actions")?.remove();
    });
    const hero = tiles[0];
    if (!hero) return;
    hero.classList.add("hero");
    if (hero.querySelector(".hero-actions")) return;
    const body = [...hero.children].find(
      (el) => el.classList && !el.classList.contains("art") && el.tagName === "DIV",
    );
    if (!body) return;
    const actions = document.createElement("div");
    actions.className = "hero-actions";
    actions.innerHTML = `${window.ReneGlyphs ? "" : ""}`;
    const play = document.createElement("span");
    play.className = "btn primary";
    play.innerHTML = window.ReneGlyphs
      ? `${window.ReneGlyphs.icon("play")}<span>Speel</span>`
      : "Speel";
    actions.appendChild(play);
    body.appendChild(actions);
  }

  function relabelNav() {
    const G = window.ReneGlyphs;
    if (!G) return;
    for (const b of document.querySelectorAll("button")) {
      const t = (b.textContent || "").trim();
      if (t === "🏠 Hoofdscherm" || t === "Hoofdscherm" && b.classList.contains("nav-home")) {
        b.classList.add("nav-home");
        b.innerHTML = `${G.icon("home")}<span>Hoofdscherm</span>`;
        b.setAttribute("aria-label", "Naar het hoofdscherm");
      } else if (t === "☰ Spelmenu") {
        b.classList.add("nav-gmenu");
        b.innerHTML = `${G.icon("menu")}<span>Spelmenu</span>`;
        b.setAttribute("aria-label", "Terug naar het menu van dit spel");
      }
    }
    for (const t of document.querySelectorAll(".nav-top")) {
      t.innerHTML = `${G.icon("chevron")}<span>Hoofdscherm</span>`;
    }
  }

  function decorateDiscovery() {
    const G = window.ReneGlyphs;
    if (!G) return;
    const fav = $("#favoritesHeading");
    if (fav) fav.innerHTML = `${G.icon("star")} Favorieten`;
    const daily = $("#dailyHeading");
    if (daily) daily.innerHTML = `${G.icon("calendar")} Vandaag`;
    const recent = $("#recentHeading");
    if (recent) recent.innerHTML = `${G.icon("recent")} Laatst gespeeld`;
    for (const b of $$(".hm-tabs button")) {
      const tab = b.dataset.tab;
      b.classList.add("glyph-tab");
      if (tab === "recent") b.innerHTML = `${G.icon("recent")}<span>Recent</span>`;
      if (tab === "fav") b.innerHTML = `${G.icon("star")}<span>Favorieten</span>`;
      if (tab === "daily") b.innerHTML = `${G.icon("calendar")}<span>Vandaag</span>`;
    }
    const ft = $("#favoritesTitle");
    if (ft) ft.innerHTML = `${G.icon("star")} Kies je favorieten`;
    const th = $("#themeModal h3");
    if (th) th.innerHTML = `${G.icon("theme")} Thema`;
    const fb = $("#fbModal h3, #feedbackModal h3");
    // feedback modal title may vary
    for (const h of $$(".modal h3")) {
      if (/Feedback geven/.test(h.textContent)) h.innerHTML = `${G.icon("feedback")} Feedback geven`;
    }
  }

  function refresh(cfg) {
    const menu = $("#menu");
    if (!menu) return;
    menu.classList.add("dash-ready");
    ensureNav(menu);
    paintChrome(cfg);
    decorateDiscovery();
    markHero(menu);
    relabelNav();
    const cont = $("#continueBtn i");
    if (cont && window.ReneGlyphs) cont.innerHTML = window.ReneGlyphs.icon("play");
  }

  window.ReneDashboard = { refresh, paintChrome, markHero, relabelNav };
})();
