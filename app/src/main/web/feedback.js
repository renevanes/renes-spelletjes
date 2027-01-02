/* ---------- Feedback: only share the visible preview, never profile data, saves or the error log ---------- */
(() => {
  // Mount before Shell.init(), so the standard focus trap and Escape handling include this dialog.
  document.body.insertAdjacentHTML('beforeend', `
<div class="modal" id="feedbackModal">
  <div class="sheet">
    <div class="fb-head">
      <button id="fbBack" class="set-back" aria-label="Bericht bewerken" hidden></button>
      <h3 id="fbTitle">Feedback</h3>
      <button id="fbClose" class="iconbtn" aria-label="Feedback sluiten"></button>
    </div>
    <div id="fbWrite">
      <div id="fbKinds" class="seg" role="group" aria-label="Soort feedback"></div>
      <label for="fbGame">Waar gaat het over?</label>
      <select id="fbGame"><option value="">Games algemeen</option></select>
      <div class="fb-label"><label for="fbText"></label><small id="fbCount"></small></div>
      <textarea id="fbText" rows="4" maxlength="1000" required autocomplete="off" aria-describedby="fbPrivacy fbCount"></textarea>
      <p id="fbPrivacy">Laat namen en andere privégegevens weg.</p>
      <button class="btn primary" id="fbNext" disabled>Bericht bekijken</button>
    </div>
    <div id="fbReview" hidden>
      <textarea id="fbPreview" aria-label="Je volledige bericht" rows="6" readonly></textarea>
      <p id="fbPublic">GitHub opent je bericht als concept. Log in en bevestig het daar zelf. Daarna is het <b>openbaar</b>.</p>
      <button class="btn primary" id="fbGithub" aria-describedby="fbPublic"></button>
      <p id="fbOther">Geen GitHub-account? Stuur je bericht zelf naar René.</p>
      <div class="row"><button class="btn" id="fbShare">Delen</button><button class="btn" id="fbCopy">Kopiëren</button></div>
      <div role="status" id="fbStatus" hidden></div>
    </div>
  </div>
</div>`);
  const modal = $('#feedbackModal'), game = $('#fbGame'), input = $('#fbText'), preview = $('#fbPreview');
  const kinds = [
    ['Bug', 'warning', 'Wat ging er mis?', 'Wat deed je vlak daarvoor? Wat verwachtte je?'],
    ['Idee', 'bulb', 'Wat zou je willen?', 'Beschrijf de nieuwe functie en hoe je die zou gebruiken.'],
    ['Vraag', 'info', 'Wat wil je weten?', 'Waar kom je niet uit?'],
    ['Anders', 'feedback', 'Je bericht', 'Wat wil je ons vertellen?']
  ];
  const { icon: glyph, label } = window.ReneGlyphs;
  $('#fbKinds').innerHTML = kinds.map(([name, ic], i) => `<button data-kind="${i}">${label(ic, name)}</button>`).join('');
  for (const g of [...GAMES].sort((a, b) => a.label.localeCompare(b.label, 'nl'))) game.add(new Option(g.label, g.id));
  $('#fbBack').innerHTML = glyph('chevron');
  $('#fbClose').innerHTML = glyph('close');
  $('#fbGithub').innerHTML = label('globe', 'Open GitHub');
  function entry(id, text, cls = 'btn') {
    const b = document.createElement('button');
    if (id) b.id = id;
    b.className = cls;
    b.innerHTML = text ? label('feedback', text) : glyph('feedback');
    b.addEventListener('click', () => open(b));
    return b;
  }
  $('#menu .menu-links').append(entry('feedbackBtn', 'Feedback', 'glyph-btn'));
  $('#setModal .sticky-actions').prepend(entry('fbOpenSettings', 'Feedback'));
  $('#tilePin').after(entry('tileFeedback', 'Feedback over dit spel'));
  $('#errGo').after(entry('errFeedback', 'Probleem melden'));
  for (const head of document.querySelectorAll('.modal .pz-kop, .modal[id$="OptModal"] .sheet > h3.met-plaatje, #optModal .sheet > h3')) {
    const b = entry('', '', 'iconbtn fb-game');
    b.title = 'Feedback over dit spel';
    b.setAttribute('aria-label', b.title);
    head.append(b);
  }
  let kind = 0, opener, title, issue, asking = false;
  function selectKind(i) {
    kind = i;
    for (const b of $('#fbKinds').children) {
      const on = +b.dataset.kind === i;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    $('label[for="fbText"]').textContent = kinds[i][2];
    input.placeholder = kinds[i][3];
  }
  function count() {
    $('#fbCount').textContent = `${input.value.length} / ${input.maxLength}`;
    $('#fbNext').disabled = !input.value.trim();
  }
  function page(review) {
    $('#fbStatus').hidden = true;
    $('#fbWrite').hidden = review;
    $('#fbReview').hidden = $('#fbBack').hidden = !review;
    $('#fbTitle').innerHTML = review ? 'Je bericht' : `<span class="h-ic">${glyph('feedback')}</span>Feedback`;
    modal.querySelector('.sheet').scrollTop = 0;
    if (modal.classList.contains('show')) (review ? $('#fbBack') : $('#fbNext')).focus({ preventScroll: true });
  }
  function status(text) {
    if (!modal.classList.contains('show') || $('#fbReview').hidden) return;
    const el = $('#fbStatus');
    el.hidden = false;
    Meld(el, text);
    el.scrollIntoView({ block: 'nearest' });
  }
  async function open(button) {
    const id = button.id === 'tileFeedback' ? GAMES.find(g => g.label === $('#tileName').textContent)?.id : SCREEN_GAME[current];
    if (!button.closest('#setModal') && appCfg.pin) {
      // The topmost active dialog in DOM order owns keyboard focus, including over a paused game.
      document.body.append($('#pinModal'));
      asking = true;
      const ok = await Shell.askPin('Pincode voor feedback');
      asking = false;
      if (!ok) return;
    }
    opener = button;
    game.value = id || '';
    input.value = '';
    selectKind(0);
    count();
    $('#fbShare').hidden = !window.Android?.shareText && typeof navigator.share !== 'function';
    page(false);
    openModal('feedbackModal');
  }
  function close() {
    modal.classList.remove('show');
    input.value = preview.value = title = issue = '';
    requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
  }
  // Cancel just this PIN prompt; leave the underlying game window intact.
  $('#pinModal').addEventListener('click', e => {
    if (asking && e.target === e.currentTarget) { e.stopImmediatePropagation(); window.__closePin(false); }
  }, true);
  // Typing in the report must not control the game underneath.
  for (const event of ['keydown', 'keyup']) modal.addEventListener(event, e => e.stopPropagation());
  $('#fbKinds').addEventListener('click', e => {
    const b = e.target.closest('[data-kind]');
    if (b) selectKind(+b.dataset.kind);
  });
  input.addEventListener('input', count);
  // The keyboard can leave less room than the top half of the form, especially in landscape.
  window.addEventListener('resize', () => {
    if (document.activeElement === input) input.scrollIntoView({ block: 'center' });
  });
  $('#fbClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal && !input.value.trim()) close(); });
  $('#fbBack').addEventListener('click', () => page(false));
  const previousBack = window.appBack;
  window.appBack = () => {
    if (asking) { window.__closePin(false); return true; }
    if (!modal.classList.contains('show')) return previousBack();
    if ($('#fbReview').hidden) close(); else page(false);
    return true;
  };
  $('#fbNext').addEventListener('click', () => {
    const message = input.value.trim();
    if (!message) return;
    const topic = game.selectedOptions[0].text, platform = window.Android ? 'Android-app' : 'Webversie';
    const header = `[${kinds[kind][0]}] ${topic}`;
    const chars = Array.from(message.replace(/\s+/g, ' '));
    title = `${header} – ${chars.slice(0, 68).join('')}${chars.length > 68 ? '…' : ''}`;
    preview.value = `${header}\nGames ${APP_VERSION} · ${platform}\n\n${message}`;
    issue = new URL('https://github.com/renevanes/renes-spelletjes/issues/new');
    issue.searchParams.set('title', title);
    issue.searchParams.set('body', preview.value);
    page(true);
    preview.scrollTop = 0;
  });
  $('#fbGithub').addEventListener('click', () => {
    // The WebView sends HTTPS links to the Android browser. On the web keep the game open.
    if (issue.href.length > 7000) {
      status('Dit bericht is te lang voor een link. Kort het in of gebruik Kopiëren.');
      return;
    }
    const link = document.createElement('a');
    link.href = issue.href;
    if (!window.Android) link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    status('Bevestig je bericht op GitHub. Lukt dat niet? Gebruik Kopiëren.');
  });
  $('#fbShare').addEventListener('click', async () => {
    $('#fbStatus').hidden = true;
    if (native('shareText', title, preview.value)) return;
    try { await navigator.share({ title, text: preview.value }); }
    catch (err) { status(err?.name === 'AbortError' ? 'Delen geannuleerd.' : 'Delen lukt niet. Gebruik Kopiëren.'); }
  });
  $('#fbCopy').addEventListener('click', async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(preview.value); copied = true; }
    catch {
      preview.focus(); preview.select();
      try { copied = document.execCommand('copy'); } catch {}
    }
    status(copied ? 'Bericht gekopieerd. Plak het in een bericht aan René.' : 'Kopieer zelf de geselecteerde tekst.');
  });
})();
