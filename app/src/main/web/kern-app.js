/* ---------- Spelletjes op de kern: het contract (kern/LEESMIJ.md, "Contract met de app (interface)") ----------
 * Staat tussen basis.js en de andere kernscripts (kern/web/volgorde.txt, plek 'contract'); tools/build_web.py zet het
 * kernblok vóór het eigen script van Spelletjes. Spelletjes houdt zijn eigen uiterlijk (keuze van Rene, 20-12-2026):
 * de opmaak van de kern (rollen.css, iconen.css, werking.css) en vooraf.html gaan niet mee, de vensters van de kern krijgen de stijl van Spelletjes.
 * Spelletjes heeft geen kernschermen: navigatie loopt via de eigen schermen (.screen) en window.appBack. */
Object.assign(kernApp, {
  scherm: () => { const s = document.querySelector('.screen.active'); return s ? s.id : ''; },
  toon: () => { },
  ga: () => { },
  terug: () => { if (typeof window.appBack === 'function') window.appBack(); },
  ouder: () => 'menu',
  balken: () => { },
});
/* thema.js van de kern roept thCss(forced) aan; die staat in kern/web/vooraf.html en zet de @media (prefers-color-scheme)-
 * regels vast. Spelletjes regelt licht en donker zelf (instelling Thema, html.light) en neemt vooraf.html niet over, dus hier niets. */
function thCss(forced){ }
/* Terugknop: eerst een open venster van de kern sluiten (vraag of menu), daarna wat Spelletjes zelf doet. */
addEventListener('load', () => {
  const eigen = window.appBack;
  window.appBack = () => {
    if ($('#modal.on')) { closeModal(null); return true; }
    if ($('#sheet.on')) { closeSheet(); return true; }
    return typeof eigen === 'function' ? eigen() : false;
  };
});
