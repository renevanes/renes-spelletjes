/* Shell glyphs: original path icons for the Games hub (no emoji / stock icon fonts). */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  function svg(body, view = "0 0 24 24") {
    return `<svg class="glyph" viewBox="${view}" aria-hidden="true" focusable="false">${body}</svg>`;
  }
  const stroke =
    'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const Glyphs = {
    theme: svg(
      `<circle cx="9" cy="10" r="5.2" fill="currentColor" opacity=".85"/><circle cx="15.5" cy="9" r="5.2" fill="currentColor" opacity=".55"/><circle cx="12.2" cy="15" r="5.2" fill="currentColor" opacity=".7"/>`,
    ),
    sound: svg(
      `<path d="M4.5 9.2h3.2L12 5.8v12.4L7.7 14.8H4.5z" fill="currentColor"/><path d="M15.2 9.2c1.1 1.1 1.1 4.5 0 5.6M17.8 7c2.2 2.1 2.2 7.9 0 10" ${stroke}/>`,
    ),
    mute: svg(
      `<path d="M4.5 9.2h3.2L12 5.8v12.4L7.7 14.8H4.5z" fill="currentColor"/><path d="M16 8.5l4 7M20 8.5l-4 7" ${stroke}/>`,
    ),
    music: svg(
      `<path d="M9 18.5a2.4 2.4 0 1 1-2.3-2.4M17.5 16.2a2.3 2.3 0 1 1-2.2-2.3" ${stroke}/><path d="M9 16.2V6.2l8.5-1.7v9.4" ${stroke}/>`,
    ),
    bell: svg(
      `<path d="M6.5 16.5h11M12 4.5v1.2M8 10.2a4 4 0 0 1 8 0c0 3.2 1.2 4.4 1.2 4.4H6.8S8 13.4 8 10.2z" ${stroke}/>`,
    ),
    settings: svg(
      `<circle cx="12" cy="12" r="3.1" ${stroke}/><path d="M12 3.6v2.2M12 18.2v2.2M4.8 7.4l1.9 1.1M17.3 15.5l1.9 1.1M4.8 16.6l1.9-1.1M17.3 8.5l1.9-1.1M3.6 12h2.2M18.2 12h2.2" ${stroke}/>`,
    ),
    home: svg(
      `<path d="M4.5 11.2 12 4.8l7.5 6.4M7 10.5V19h10v-8.5" ${stroke}/>`,
    ),
    menu: svg(
      `<path d="M5 7.5h14M5 12h14M5 16.5h14" ${stroke}/>`,
    ),
    star: svg(
      `<path d="M12 4.6l2.1 4.4 4.8.6-3.5 3.4.9 4.8L12 15.6l-4.3 2.2.9-4.8-3.5-3.4 4.8-.6z" ${stroke}/>`,
    ),
    starFill: svg(
      `<path d="M12 4.6l2.1 4.4 4.8.6-3.5 3.4.9 4.8L12 15.6l-4.3 2.2.9-4.8-3.5-3.4 4.8-.6z" fill="currentColor"/>`,
    ),
    calendar: svg(
      `<rect x="4.5" y="6" width="15" height="13.5" rx="2" ${stroke}/><path d="M8 4.5v3M16 4.5v3M4.5 10.5h15" ${stroke}/>`,
    ),
    recent: svg(
      `<circle cx="12" cy="12" r="7.5" ${stroke}/><path d="M12 8.2v4.3l3 1.8" ${stroke}/>`,
    ),
    search: svg(
      `<circle cx="10.5" cy="10.5" r="5.2" ${stroke}/><path d="M14.5 14.5 19 19" ${stroke}/>`,
    ),
    close: svg(`<path d="M7 7l10 10M17 7 7 17" ${stroke}/>`),
    stats: svg(
      `<path d="M5.5 18.5V11M12 18.5V6.5M18.5 18.5v-5" ${stroke}/>`,
    ),
    trophy: svg(
      `<path d="M8.5 19.2h7M12 15.5v3.7M7.2 5.5h9.6v4.2a4.8 4.8 0 0 1-9.6 0z" ${stroke}/><path d="M7.2 7H5.4a2.4 2.4 0 0 0 2.3 3.4M16.8 7h1.8a2.4 2.4 0 0 1-2.3 3.4" ${stroke}/>`,
    ),
    pin: svg(
      `<path d="M9.2 13.8 5.8 18.5M10 4.8l6.5 3.4-2.2 4.2-4.3-2.3zM14.2 12.5l2.8 5.2" ${stroke}/>`,
    ),
    feedback: svg(
      `<path d="M5.5 6.5h13a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H11l-3.8 3v-3H5.5A1.5 1.5 0 0 1 4 15V8a1.5 1.5 0 0 1 1.5-1.5z" ${stroke}/>`,
    ),
    play: svg(
      `<path d="M8.5 6.5v11l9-5.5z" fill="currentColor"/>`,
    ),
    games: svg(
      `<rect x="4.5" y="4.5" width="6.5" height="6.5" rx="1.4" ${stroke}/><rect x="13" y="4.5" width="6.5" height="6.5" rx="1.4" ${stroke}/><rect x="4.5" y="13" width="6.5" height="6.5" rx="1.4" ${stroke}/><rect x="13" y="13" width="6.5" height="6.5" rx="1.4" ${stroke}/>`,
    ),
    chevron: svg(`<path d="M14.5 6.5 9 12l5.5 5.5" ${stroke}/>`),
  };
  function icon(name) {
    return Glyphs[name] || "";
  }
  function label(name, text) {
    return `${icon(name)}<span class="glyph-label">${text}</span>`;
  }
  function button(name, text) {
    return text ? label(name, text) : icon(name);
  }
  function soundFor(cfg) {
    if (cfg.mute || (cfg.music === "uit" && cfg.sfxVol === "uit")) return "mute";
    if (cfg.music === "uit") return "bell";
    if (cfg.sfxVol === "uit") return "music";
    return "sound";
  }
  window.ReneGlyphs = { icon, label, button, soundFor, all: Glyphs };
})();
