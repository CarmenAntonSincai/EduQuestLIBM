/* =====================================================================
   EduQuest Primar · MOTORUL JOCULUI (js/motor.js)

   Acest fișier transformă datele din discipline/*.html în pagini de joc:
   harta misiunilor, explicația, provocările, XP, stelele și progresul.

   Pentru a adăuga CONȚINUT nu modifici acest fișier: scrii doar date
   în fișierul lumii tale (de exemplu discipline/matematica.html).

   Pentru a adăuga un TIP NOU de exercițiu nu modifici nici acum acest fișier:
   creezi js/tipuri/<numele-tipului>.js după modelul js/tipuri/litera-lipsa.js
   și îl încarci în pagina lumii tale, după motor.js.

   Ce oferă motorul (obiectul global EduQuest):
     EduQuest.lume(definitie)   desenează pagina unei lumi (discipline)
     EduQuest.harta(lumi, jocuri) desenează pagina principală (index.html); jocuri = jocurile CodeQuest
     EduQuest.tip(nume, def)    înregistrează un tip de exercițiu
     EduQuest.util              funcții ajutătoare: esc, amesteca, norm, vorbeste, icon

   Modificările în motor.js se fac doar cu acordul profesorului,
   pentru că toate lumile depind de el.
   ===================================================================== */
(function () {
  'use strict';

  const CHEIE = 'eduquest-primar-v1';          // cheia sub care se salvează progresul în browser
  const XP_NIVEL = 100;                         // câte XP are un nivel
  const CLASE = { CP: 'Clasa pregătitoare', I: 'Clasa I', II: 'Clasa a II-a', III: 'Clasa a III-a', IV: 'Clasa a IV-a' };
  const ORDINE_CLASE = ['CP', 'I', 'II', 'III', 'IV'];
  const TIPURI = {};

  /* ---------------- utilitare ---------------- */
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  // compară răspunsuri scrise fără să conteze literele mari, diacriticele, spațiile și punctuația
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.,!?;:'"„”«»\s]/g, '');
  function amesteca(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.length > 1 && a.every((x, i) => x === lista[i])) a.reverse(); // nu lăsăm niciodată ordinea corectă
    return a;
  }

  /* ---------------- progresul (salvat în browser) ---------------- */
  const gol = () => ({ xp: 0, gata: {} });
  function citeste() {
    try { const r = localStorage.getItem(CHEIE); if (r) return Object.assign(gol(), JSON.parse(r)); } catch (e) { /* fără stocare */ }
    return gol();
  }
  function salveaza() { try { localStorage.setItem(CHEIE, JSON.stringify(P)); } catch (e) { /* fără stocare */ } }
  let P = citeste();

  /* ---------------- vocea (citește textul cu voce tare) ---------------- */
  const poateVorbi = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  const faraEmoji = t => String(t).replace(/\p{Extended_Pictographic}|️|‍/gu, '').replace(/[„”"]/g, '').trim();
  function vorbeste(text, limba = 'ro-RO') {
    if (!poateVorbi) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(faraEmoji(text));
      u.lang = limba; u.rate = 0.9;
      const prefix = limba.slice(0, 2).toLowerCase();
      const v = speechSynthesis.getVoices().find(x => (x.lang || '').toLowerCase().startsWith(prefix));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* vocea nu e disponibilă */ }
  }
  if (poateVorbi) { try { speechSynthesis.getVoices(); } catch (e) { /* ignorăm */ } }

  /* ---------------- desene (SVG) ---------------- */
  const L_ = 'var(--line)';
  const icon = {
    difuzor: `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5c1.2 1 1.8 2.2 1.8 3.5s-.6 2.5-1.8 3.5M18.6 6c2 1.6 3 3.7 3 6s-1 4.4-3 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    inapoi: `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    bifa: `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    x: `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>`,
    sageata: (dir, m = 28) => `<svg width="${m}" height="${m}" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${{ sus: 0, dreapta: 90, jos: 180, stanga: 270 }[dir] || 0}deg)"><path d="M12 20V5M5 11.5L12 4.5l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    robot: `<svg viewBox="0 0 40 40" aria-label="robotul Bip"><line x1="20" y1="5" x2="20" y2="11" stroke="${L_}" stroke-width="2.5"/><circle cx="20" cy="5" r="3.2" fill="var(--sun)" stroke="${L_}" stroke-width="2"/><rect x="7" y="11" width="26" height="21" rx="7" fill="var(--lume-informatica)" stroke="${L_}" stroke-width="2.5"/><circle cx="15" cy="20" r="3.6" fill="var(--surface)"/><circle cx="25" cy="20" r="3.6" fill="var(--surface)"/><circle cx="15.6" cy="20.4" r="1.6" fill="${L_}"/><circle cx="25.6" cy="20.4" r="1.6" fill="${L_}"/><path d="M15 27h10" stroke="var(--surface)" stroke-width="2.5" stroke-linecap="round"/><rect x="11" y="32" width="6" height="5" rx="2" fill="${L_}"/><rect x="23" y="32" width="6" height="5" rx="2" fill="${L_}"/></svg>`,
    copac: `<svg viewBox="0 0 40 40" aria-label="copac"><rect x="17" y="24" width="6" height="12" rx="2" fill="var(--lume-istorie)" stroke="${L_}" stroke-width="1.5"/><circle cx="20" cy="17" r="12" fill="var(--lume-stiinte)" stroke="${L_}" stroke-width="2.5"/></svg>`
  };
  function stea(aprinsa, m = 18) {
    return `<svg width="${m}" height="${m}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="${aprinsa ? 'var(--sun)' : 'var(--soft)'}" stroke="${L_}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  }
  const stele = (n, m) => `<span class="stars" aria-label="${n} din 3 stele">${[1, 2, 3].map(i => stea(i <= n, m)).join('')}</span>`;
  // Ofi, bufnița care îi ghidează pe copii
  function bufnita(m = 56) {
    return `<svg width="${m}" height="${m}" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 24 L15 7 L27 17 Z M51 24 L49 7 L37 17 Z" fill="var(--sun)" stroke="${L_}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="24" fill="var(--sun)" stroke="${L_}" stroke-width="3"/>
      <ellipse cx="32" cy="45" rx="12" ry="11" fill="var(--surface)" stroke="${L_}" stroke-width="2"/>
      <path d="M26 44 q3 3 6 0 q3 3 6 0 M27 50 q2.5 2.5 5 0 q2.5 2.5 5 0" fill="none" stroke="${L_}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="23" cy="28" r="9" fill="var(--surface)" stroke="${L_}" stroke-width="2.5"/>
      <circle cx="41" cy="28" r="9" fill="var(--surface)" stroke="${L_}" stroke-width="2.5"/>
      <circle cx="24" cy="29" r="3.8" fill="var(--ink)"/><circle cx="40" cy="29" r="3.8" fill="var(--ink)"/>
      <circle cx="25.2" cy="27.6" r="1.2" fill="var(--surface)"/><circle cx="41.2" cy="27.6" r="1.2" fill="var(--surface)"/>
      <path d="M29 35 L32 40 L35 35 Z" fill="var(--beak)" stroke="${L_}" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }
  // simbolul fiecărei lumi, pentru carduri și stickere
  const SIMBOL = {
    matematica: '<text x="12" y="16.2" text-anchor="middle" font-size="10.5" font-weight="800" font-family="Baloo 2, sans-serif" fill="currentColor">1+2</text>',
    engleza: '<text x="12" y="16.2" text-anchor="middle" font-size="10.5" font-weight="800" font-family="Baloo 2, sans-serif" fill="currentColor">Hi!</text>',
    franceza: '<text x="12" y="16.2" text-anchor="middle" font-size="10" font-weight="800" font-family="Baloo 2, sans-serif" fill="currentColor">Oui</text>',
    informatica: '<text x="12" y="16" text-anchor="middle" font-size="10" font-weight="800" font-family="Baloo 2, sans-serif" fill="currentColor">&lt;/&gt;</text>',
    stiinte: '<path d="M6.5 17.5C6.5 10 11 6.5 18 6.5c0 7-3.5 11-11.5 11zM6.5 17.5l6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    istorie: '<path d="M8 5h8M8 19h8M9 5c0 4 6 5 6 7s-6 3-6 7M15 5c0 4-6 5-6 7s6 3 6 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    geografie: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.9"/><ellipse cx="12" cy="12" rx="3" ry="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 12h14" stroke="currentColor" stroke-width="1.6"/>'
  };
  function insigna(id, m = 52, culoare) {
    const c = culoare || `var(--lume-${id}, var(--lume-implicit))`;
    const s = SIMBOL[id] || `<text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" font-family="Baloo 2, sans-serif" fill="currentColor">${esc(String(id).slice(0, 2).toUpperCase())}</text>`;
    return `<svg width="${m}" height="${m}" viewBox="0 0 24 24" aria-hidden="true" style="color:var(--on-world)"><circle cx="12" cy="12" r="11" fill="${c}" stroke="${L_}" stroke-width="1.2"/>${s}</svg>`;
  }

  /* ---------------- tipurile de exerciții ---------------- */
  /* Un tip are:
       eticheta      numele afișat copilului (de ex. „Alege răspunsul”)
       incercari     de câte ori poate greși copilul înainte să i se arate răspunsul
       valideaza(q)  întoarce o listă de mesaje de eroare pentru autorul misiunii
       start(q)      întoarce starea de pornire a exercițiului (un obiect)
       deseneaza(q, stare, blocat)   întoarce HTML-ul exercițiului
       actiune(nume, valoare, q, stare, api)   se apelează la clic pe un element cu data-t="nume" data-v="valoare"
       raspuns(q)    textul răspunsului corect, arătat după ultima încercare
       stil          (opțional) CSS adăugat în pagină
     api: raspunde(corect, {mesaj}), redeseneaza(), curataMesaj(), vorbeste(text, limba), lume */
  function tip(nume, def) {
    if (!def || typeof def.deseneaza !== 'function') { console.error(`EduQuest.tip("${nume}"): lipsește funcția deseneaza`); return; }
    TIPURI[nume] = Object.assign({ eticheta: nume, incercari: 2, valideaza: () => [], start: () => ({}), actiune: () => {}, raspuns: () => '' }, def);
    if (def.stil) { const s = document.createElement('style'); s.textContent = def.stil; document.head.appendChild(s); }
  }

  tip('grila', {
    eticheta: 'Alege răspunsul', incercari: 2,
    valideaza(q) {
      if (!Array.isArray(q.variante) || q.variante.length < 2) return ['are nevoie de cel puțin 2 „variante”'];
      if (!Number.isInteger(q.corect) || q.corect < 0 || q.corect >= q.variante.length) return [`„corect” trebuie să fie un număr între 0 și ${q.variante.length - 1} (poziția răspunsului bun, numărând de la 0)`];
      return [];
    },
    start: () => ({ gresite: [] }),
    deseneaza(q, s, blocat) {
      return `<div class="opts">${q.variante.map((v, i) => {
        const cls = s.gresite.includes(i) ? 'wrong' : (blocat && i === q.corect ? 'right' : '');
        return `<button class="opt ${cls}" data-t="alege" data-v="${i}" ${blocat || s.gresite.includes(i) ? 'disabled' : ''}><span class="k">${'ABCDEFGH'[i]}</span><span>${esc(v)}</span></button>`;
      }).join('')}</div>`;
    },
    actiune(a, v, q, s, api) { const i = +v; if (i === q.corect) api.raspunde(true); else { s.gresite.push(i); api.raspunde(false); } },
    raspuns: q => q.variante[q.corect]
  });

  tip('af', {
    eticheta: 'Adevărat sau fals', incercari: 1,
    valideaza: q => typeof q.corect === 'boolean' ? [] : ['„corect” trebuie să fie true (adevărat) sau false (fals), scris fără ghilimele'],
    start: () => ({ ales: null }),
    deseneaza(q, s, blocat) {
      return `<div class="af">${[true, false].map(v => {
        const cls = blocat ? (v === q.corect ? 'right' : (s.ales === v ? 'wrong' : '')) : '';
        return `<button class="opt ${cls}" data-t="alege" data-v="${v}" ${blocat ? 'disabled' : ''}>${v ? icon.bifa : icon.x}<span>${v ? 'Adevărat' : 'Fals'}</span></button>`;
      }).join('')}</div>`;
    },
    actiune(a, v, q, s, api) { s.ales = v === 'true'; api.raspunde(s.ales === q.corect); },
    raspuns: q => q.corect ? 'Adevărat' : 'Fals'
  });

  tip('scurt', {
    eticheta: 'Scrie răspunsul', incercari: 2,
    valideaza: q => Array.isArray(q.raspunsuri) && q.raspunsuri.length ? [] : ['are nevoie de „raspunsuri”: lista răspunsurilor acceptate, de exemplu [\'14\']'],
    start: () => ({ text: '' }),
    deseneaza(q, s, blocat) {
      const numeric = q.raspunsuri.every(r => /^\d+$/.test(String(r)));
      return `<div class="short"><input id="eq-raspuns" data-enter autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="${numeric ? 'numeric' : 'text'}" placeholder="${esc(q.sugestie || 'Scrie aici')}" value="${esc(s.text)}" ${blocat ? 'disabled' : ''} aria-label="Răspunsul tău"><button class="btn go" data-t="verifica" ${blocat ? 'disabled' : ''}>Verifică</button></div>`;
    },
    actiune(a, v, q, s, api) {
      const inp = document.getElementById('eq-raspuns');
      s.text = inp ? inp.value : '';
      if (!s.text.trim()) { if (inp) inp.focus(); return; }
      api.raspunde(q.raspunsuri.some(r => norm(r) === norm(s.text)));
    },
    raspuns: q => q.raspunsuri[0]
  });

  tip('ordine', {
    eticheta: 'Pune în ordine', incercari: 2,
    valideaza: q => Array.isArray(q.elemente) && q.elemente.length >= 2 ? [] : ['are nevoie de cel puțin 2 „elemente”, scrise în ordinea corectă'],
    start: q => ({ pool: amesteca(q.elemente.map((_, i) => i)), ales: [] }),
    deseneaza(q, s, blocat) {
      const arata = blocat && s.ales.length !== q.elemente.length ? q.elemente.map((_, i) => i) : s.ales;
      const sloturi = arata.map((idx, p) => `<button class="tile placed" data-t="scoate" data-v="${p}" ${blocat ? 'disabled' : ''}><span class="n">${p + 1}.</span>${esc(q.elemente[idx])}</button>`).join('');
      const rest = s.pool.filter(i => !s.ales.includes(i)).map(i => `<button class="tile" data-t="pune" data-v="${i}">${esc(q.elemente[i])}</button>`).join('');
      return `<div class="order-slots" aria-label="Ordinea ta">${sloturi || '<span class="ph">Atinge cartonașele de mai jos, pe rând, în ordinea corectă.</span>'}</div>
        ${blocat ? '' : `<div class="pool">${rest}</div><div class="row"><button class="btn go" data-t="verifica" ${s.ales.length < q.elemente.length ? 'disabled' : ''}>Verifică ordinea</button></div>`}`;
    },
    actiune(a, v, q, s, api) {
      if (a === 'pune') { s.ales.push(+v); api.redeseneaza(); }
      else if (a === 'scoate') { s.ales.splice(+v, 1); api.redeseneaza(); }
      else if (a === 'verifica') { const ok = s.ales.every((x, i) => x === i); if (!ok) s.ales = []; api.raspunde(ok); }
    },
    raspuns: q => q.elemente.join(' → ')
  });

  tip('perechi', {
    eticheta: 'Potrivește perechile', incercari: 99,
    valideaza(q) {
      if (!Array.isArray(q.perechi) || q.perechi.length < 2) return ['are nevoie de cel puțin 2 „perechi”, de forma [\'stânga\', \'dreapta\']'];
      return q.perechi.some(p => !Array.isArray(p) || p.length !== 2) ? ['fiecare pereche are exact 2 elemente: [\'stânga\', \'dreapta\']'] : [];
    },
    start: q => ({ stanga: amesteca(q.perechi.map((_, i) => i)), dreapta: amesteca(q.perechi.map((_, i) => i)), sel: null, gata: [], gresit: null }),
    deseneaza(q, s, blocat) {
      const item = (parte, i) => {
        const done = s.gata.includes(i) || blocat;
        const sel = s.sel && s.sel.parte === parte && s.sel.i === i;
        const gr = s.gresit && s.gresit[parte] === i;
        return `<button class="pitem ${done ? 'done' : ''} ${sel ? 'sel' : ''} ${gr ? 'shake' : ''}" data-t="${parte}" data-v="${i}" ${done ? 'disabled' : ''}>${esc(q.perechi[i][parte === 's' ? 0 : 1])}</button>`;
      };
      return `<p class="ph">Atinge un cartonaș din stânga, apoi perechea lui din dreapta.</p>
        <div class="perechi"><div class="pcol">${s.stanga.map(i => item('s', i)).join('')}</div><div class="pcol">${s.dreapta.map(i => item('d', i)).join('')}</div></div>`;
    },
    actiune(a, v, q, s, api) {
      const i = +v; s.gresit = null;
      if (!s.sel || s.sel.parte === a) { s.sel = { parte: a, i }; return api.redeseneaza(); }
      const st = a === 's' ? i : s.sel.i, dr = a === 'd' ? i : s.sel.i;
      s.sel = null;
      if (st === dr) {
        s.gata.push(st);
        if (s.gata.length === q.perechi.length) return api.raspunde(true);
        api.curataMesaj(); return api.redeseneaza();
      }
      s.gresit = { s: st, d: dr };
      api.raspunde(false, { mesaj: 'Perechea aceasta nu se potrivește.' });
    },
    raspuns: q => q.perechi.map(p => `${p[0]} – ${p[1]}`).join(', ')
  });

  /* robotul Bip: harta e o listă de rânduri; S = start, G = steaua, # = copac, . = drum liber */
  const DIR = { sus: [-1, 0], jos: [1, 0], stanga: [0, -1], dreapta: [0, 1] };
  const NUME_DIR = { sus: 'sus', jos: 'jos', stanga: 'stânga', dreapta: 'dreapta' };
  const SAGEATA = { sus: '↑', jos: '↓', stanga: '←', dreapta: '→' };
  function citesteHarta(h) {
    const rows = h.map(r => String(r)); let s = null, g = null;
    rows.forEach((r, i) => [...r].forEach((c, j) => { if (c === 'S') s = [i, j]; if (c === 'G') g = [i, j]; }));
    return { rows, s, g, h: rows.length, w: rows[0] ? rows[0].length : 0 };
  }
  const liber = (H, r, c) => r >= 0 && c >= 0 && r < H.h && c < H.w && H.rows[r][c] !== '#';
  function drumMinim(H) { // căutare în lățime (BFS): cel mai scurt drum de la S la G
    const k = (r, c) => r * 1000 + c, prev = new Map([[k(...H.s), null]]), coada = [H.s];
    while (coada.length) {
      const [r, c] = coada.shift();
      if (r === H.g[0] && c === H.g[1]) {
        const drum = []; let p = prev.get(k(r, c));
        while (p) { drum.unshift(p.d); p = prev.get(p.k); }
        return drum;
      }
      for (const d of ['dreapta', 'jos', 'stanga', 'sus']) {
        const nr = r + DIR[d][0], nc = c + DIR[d][1];
        if (liber(H, nr, nc) && !prev.has(k(nr, nc))) { prev.set(k(nr, nc), { k: k(r, c), d }); coada.push([nr, nc]); }
      }
    }
    return null;
  }
  tip('robot', {
    eticheta: 'Programează robotul', incercari: 3,
    valideaza(q) {
      if (!Array.isArray(q.harta) || !q.harta.length) return ['are nevoie de „harta”: o listă de rânduri, de exemplu [\'S..G\']'];
      const H = citesteHarta(q.harta), e = [];
      if (H.rows.some(r => r.length !== H.w)) e.push('toate rândurile din „harta” trebuie să aibă aceeași lungime');
      if (H.rows.some(r => /[^SG#.]/.test(r))) e.push('în „harta” folosește doar S (start), G (steaua), # (copac) și . (drum liber)');
      if (!H.s) e.push('„harta” nu are S (locul de plecare)');
      if (!H.g) e.push('„harta” nu are G (steaua)');
      if (!e.length && !drumMinim(H)) e.push('steaua nu poate fi atinsă: copacii blochează drumul');
      return e;
    },
    start(q) { const H = citesteHarta(q.harta); return { H, program: [], poz: H.s.slice(), urma: [], ruleaza: false }; },
    deseneaza(q, s, blocat) {
      const max = q.maxPasi || 12, H = s.H; let celule = '';
      for (let r = 0; r < H.h; r++) for (let c = 0; c < H.w; c++) {
        const ch = H.rows[r][c], aici = r === s.poz[0] && c === s.poz[1];
        const urma = s.urma.some(p => p[0] === r && p[1] === c);
        celule += `<div class="celula ${urma ? 'urma' : ''} ${ch === 'G' ? 'tinta' : ''}">${aici ? icon.robot : ch === 'G' ? stea(true, 40) : ch === '#' ? icon.copac : ''}</div>`;
      }
      const chips = s.program.map((d, i) => `<button class="cmd-chip" data-t="scoate" data-v="${i}" ${s.ruleaza || blocat ? 'disabled' : ''} aria-label="Pasul ${i + 1}: ${NUME_DIR[d]}. Apasă ca să-l ștergi."><span class="n">${i + 1}</span>${icon.sageata(d, 24)}</button>`).join('');
      return `<div class="robot">
        <div class="grila-robot" style="--cols:${H.w}" role="img" aria-label="Harta: robotul Bip trebuie să ajungă la stea, ocolind copacii.">${celule}</div>
        <div class="program" aria-label="Programul tău">${chips || '<span class="ph">Apasă săgețile de mai jos ca să scrii programul lui Bip.</span>'}</div>
        ${blocat ? '' : `<div class="comenzi">${['stanga', 'sus', 'jos', 'dreapta'].map(d => `<button class="btn cmd" data-t="adauga" data-v="${d}" ${s.ruleaza || s.program.length >= max ? 'disabled' : ''} aria-label="Adaugă pasul ${NUME_DIR[d]}">${icon.sageata(d, 30)}</button>`).join('')}</div>
        <div class="row"><button class="btn go" data-t="porneste" ${s.ruleaza || !s.program.length ? 'disabled' : ''}>Pornește robotul</button><button class="btn" data-t="sterge" ${s.ruleaza || !s.program.length ? 'disabled' : ''}>Șterge tot</button><span class="pasi">${s.program.length} din ${max} pași</span></div>`}
      </div>`;
    },
    actiune(a, v, q, s, api) {
      if (s.ruleaza) return;
      const max = q.maxPasi || 12;
      const laStart = () => { s.poz = s.H.s.slice(); s.urma = []; };
      if (a === 'adauga' && DIR[v] && s.program.length < max) { s.program.push(v); laStart(); return api.redeseneaza(); }
      if (a === 'scoate') { s.program.splice(+v, 1); laStart(); return api.redeseneaza(); }
      if (a === 'sterge') { s.program = []; laStart(); return api.redeseneaza(); }
      if (a !== 'porneste' || !s.program.length) return;
      s.ruleaza = true; laStart(); s.urma = [s.poz.slice()]; api.redeseneaza();
      let i = 0;
      const pas = () => {
        if (i >= s.program.length) { s.ruleaza = false; return api.raspunde(false, { mesaj: 'Bip s-a oprit, dar nu a ajuns la stea.' }); }
        const d = DIR[s.program[i]], nr = s.poz[0] + d[0], nc = s.poz[1] + d[1]; i++;
        if (!liber(s.H, nr, nc)) {
          s.ruleaza = false;
          const afara = nr < 0 || nc < 0 || nr >= s.H.h || nc >= s.H.w;
          return api.raspunde(false, { mesaj: afara ? `La pasul ${i}, Bip ar fi ieșit de pe hartă.` : `La pasul ${i}, Bip s-a lovit de un copac.` });
        }
        s.poz = [nr, nc]; s.urma.push([nr, nc]); api.redeseneaza();
        if (nr === s.H.g[0] && nc === s.H.g[1]) { s.ruleaza = false; return setTimeout(() => api.raspunde(true), 250); }
        setTimeout(pas, 420);
      };
      setTimeout(pas, 380);
    },
    raspuns(q) { const d = drumMinim(citesteHarta(q.harta)); return d ? d.map(x => SAGEATA[x]).join(' ') : ''; }
  });

  /* ---------------- pagina unei lumi ---------------- */
  let L = null;            // lumea (disciplina) curentă
  let R = null;            // misiunea în curs
  let radacina = '../';    // drumul spre index.html
  let main = null;
  let erori = [];          // erori găsite în datele lumii
  const eroriMisiune = {}; // index misiune -> erori

  function montaza() {
    const gazda = document.getElementById('app') || document.body;
    const simboluri = ['⭐', '📚', '✏️', '🌍', '🔢', '🎨', '🦉', '💡', '🧩', '🎵'];
    const plutitoare = Array.from({ length: 16 }, (_, i) =>
      `<span style="left:${(Math.random() * 94).toFixed(1)}%;top:${(Math.random() * 90).toFixed(1)}%;font-size:${Math.round(26 + Math.random() * 32)}px;animation-duration:${(6 + Math.random() * 7).toFixed(1)}s;animation-delay:-${(Math.random() * 8).toFixed(1)}s">${simboluri[i % simboluri.length]}</span>`).join('');
    gazda.innerHTML = `<div class="floaters" aria-hidden="true">${plutitoare}</div><div class="wrap">
      <header class="top">
        <a class="brand" href="${radacina}index.html" aria-label="EduQuest, pagina principală">${bufnita(44)}<span><b>EduQuest</b><small>pentru clasele primare</small></span></a>
        <div class="player" aria-live="polite"><span class="lvl" id="eq-nivel"></span><span class="xpbox"><span class="xpbar"><i id="eq-xp"></i></span><span class="xptext" id="eq-xptext"></span></span></div>
      </header>
      <main id="eq-main"></main></div>`;
    main = document.getElementById('eq-main');
  }
  function actualizeazaAntet() {
    const n = Math.floor(P.xp / XP_NIVEL) + 1, r = P.xp % XP_NIVEL;
    const el = id => document.getElementById(id);
    if (!el('eq-nivel')) return;
    el('eq-nivel').textContent = `Nivelul ${n}`;
    el('eq-xp').style.width = r + '%';
    el('eq-xptext').textContent = `${P.xp} XP · încă ${XP_NIVEL - r} până la nivelul ${n + 1}`;
  }
  const btnAsculta = (cheie, eticheta = 'Ascultă') => poateVorbi ? `<button class="say" data-act="asculta" data-v="${cheie}">${icon.difuzor}<span>${eticheta}</span></button>` : '';
  const idMisiune = (m, i) => m.id && String(m.id).startsWith(L.id + '-') ? m.id : `${L.id}-${m.id || i + 1}`;
  const jucabila = i => !L.misiuni[i].deConstruit && !(eroriMisiune[i] || []).length;

  function valideaza() {
    erori = [];
    if (!L.id) erori.push('Lumea nu are „id”.');
    if (!Array.isArray(L.misiuni) || !L.misiuni.length) { erori.push('Lumea nu are nicio misiune în lista „misiuni”.'); L.misiuni = []; }
    const vazute = {};
    L.misiuni.forEach((m, i) => {
      const e = [], unde = `Misiunea ${i + 1}${m.titlu ? ` („${m.titlu}”)` : ''}`;
      if (!m.titlu) e.push(`${unde}: lipsește „titlu”.`);
      if (m.clasa && !CLASE[m.clasa]) e.push(`${unde}: „clasa” trebuie să fie una dintre CP, I, II, III, IV.`);
      const id = idMisiune(m, i);
      if (vazute[id]) e.push(`${unde}: are același „id” ca misiunea ${vazute[id]}.`); else vazute[id] = i + 1;
      if (!m.deConstruit) {
        if (!m.explicatie) e.push(`${unde}: lipsește „explicatie”.`);
        if (!Array.isArray(m.provocari) || !m.provocari.length) e.push(`${unde}: nu are „provocari”.`);
        else m.provocari.forEach((q, j) => {
          const u2 = `${unde}, provocarea ${j + 1}`;
          if (!q || typeof q !== 'object') { e.push(`${u2}: nu este un obiect { ... }.`); return; }
          if (!q.intrebare) e.push(`${u2}: lipsește „intrebare”.`);
          const t = TIPURI[q.tip];
          if (!t) { e.push(`${u2}: tipul „${q.tip}” nu există. Tipuri încărcate: ${Object.keys(TIPURI).join(', ')}. Dacă e un tip nou, ai încărcat fișierul lui din js/tipuri/?`); return; }
          try { t.valideaza(q).forEach(x => e.push(`${u2} (${q.tip}): ${x}`)); } catch (err) { e.push(`${u2}: eroare la verificare: ${err.message}`); }
        });
      }
      eroriMisiune[i] = e; erori.push(...e);
    });
    if (erori.length) console.warn('EduQuest: probleme în datele lumii\n- ' + erori.join('\n- '));
  }

  function vedereLume() {
    const grupe = {};
    L.misiuni.forEach((m, i) => { const c = CLASE[m.clasa] ? m.clasa : '?'; (grupe[c] = grupe[c] || []).push(i); });
    const chei = Object.keys(grupe).sort((a, b) => (ORDINE_CLASE.indexOf(a) + 1 || 99) - (ORDINE_CLASE.indexOf(b) + 1 || 99));
    const card = i => {
      const m = L.misiuni[i], nr = i + 1;
      if (m.deConstruit) return `<li class="mcard build"><span class="dot">${nr}</span><span class="meta"><b>${esc(m.titlu)}</b><small>În curând${m.idee ? ': ' + esc(m.idee) : ''}</small></span></li>`;
      if ((eroriMisiune[i] || []).length) return `<li class="mcard err"><span class="dot">${nr}</span><span class="meta"><b>${esc(m.titlu || 'Misiune fără titlu')}</b><small>Are erori. Vezi panoul de sus.</small></span></li>`;
      const g = P.gata[idMisiune(m, i)];
      return `<li class="mcard ${g ? 'done' : 'open'}"><span class="dot">${g ? '✓' : nr}</span>
        <span class="meta"><b>${esc(m.titlu)}</b><small>${g ? stele(g.stele, 16) : `${m.provocari.length} provocări · până la ${m.provocari.length * 20} XP`}</small></span>
        <button class="btn ${g ? '' : 'go'}" data-act="start" data-v="${i}">${g ? 'Reia' : 'Start'}</button></li>`;
    };
    const panou = erori.length ? `<section class="dev" role="alert"><b>Pentru echipă: am găsit ${erori.length} ${erori.length === 1 ? 'problemă' : 'probleme'} în datele acestei lumi</b>
      <p>Repară-le în fișierul lumii. Misiunile cu erori nu pot fi jucate până atunci.</p><ul>${erori.map(e => `<li>${esc(e)}</li>`).join('')}</ul></section>` : '';
    return `${panou}<section class="wband">
        <a class="back" href="${radacina}index.html">${icon.inapoi} Toate lumile</a>
        <div class="t">${insigna(L.id, 58)}<h1>${esc(L.nume)}</h1></div>
        ${L.descriere ? `<p>${esc(L.descriere)}</p>` : ''}
        ${L.autor ? `<small>Lume construită de ${esc(L.autor)}</small>` : ''}
      </section>
      ${chei.map(c => `<h2 class="clasa-titlu">${c === '?' ? 'Alte misiuni' : CLASE[c]}</h2><ol class="mlist">${grupe[c].map(card).join('')}</ol>`).join('')}`;
  }

  const misiune = () => L.misiuni[R.mi];
  const provocare = () => misiune().provocari[R.qi];
  const crumb = m => `${esc(L.nume)}${CLASE[m.clasa] ? ' · ' + CLASE[m.clasa] : ''}`;

  function vedereIntro() {
    const m = misiune(), tipuri = [...new Set(m.provocari.map(q => TIPURI[q.tip].eticheta))];
    return `<section class="stage">
      <span class="crumb">${crumb(m)}</span>
      <h1>${esc(m.titlu)}</h1>
      ${m.poveste ? `<div class="hello" style="margin:0">${bufnita(64)}<div class="bubble"><p>${esc(m.poveste)}</p>${btnAsculta('poveste')}</div></div>` : ''}
      <div class="facts"><span class="chip">${m.provocari.length} provocări</span><span class="chip">până la ${m.provocari.length * 20} XP</span>${tipuri.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      <div class="row"><button class="btn go" data-act="invata">Începe misiunea</button><button class="btn" data-act="lume">Înapoi la misiuni</button></div>
      <details><summary>Pentru echipă: cum arată misiunea aceasta în date</summary><pre>${esc(JSON.stringify(m, null, 2))}</pre></details>
    </section>`;
  }

  function vedereInvata() {
    const m = misiune();
    return `<section class="stage">
      <span class="crumb">${esc(m.titlu)}</span>
      <div class="qhead"><h2>Ce învățăm</h2>${btnAsculta('explicatie')}</div>
      <p class="explain">${esc(m.explicatie)}</p>
      ${m.exemplu ? `<div class="example"><b>Exemplu</b>${esc(m.exemplu)}</div>` : ''}
      <div class="row"><button class="btn go" data-act="incepe">Am înțeles, la provocări!</button></div>
    </section>`;
  }

  function vedereProvocare() {
    const m = misiune(), q = provocare(), t = TIPURI[q.tip];
    const puncte = m.provocari.map((_, i) => `<i class="${i < R.qi ? 'on' : i === R.qi ? 'now' : ''}"></i>`).join('');
    let corp;
    try { corp = t.deseneaza(q, R.st, R.blocat, L); } catch (e) { corp = `<div class="dev"><b>Exercițiul nu a putut fi desenat</b><p>${esc(e.message)}</p></div>`; console.error(e); }
    const ultima = R.qi === m.provocari.length - 1;
    const fb = R.fb ? `<div class="fb ${R.fb.k}" role="status"><b>${esc(R.fb.t)}</b>${R.fb.x ? `<p>${esc(R.fb.x)}</p>` : ''}</div>` : '';
    return `<section class="stage">
      <div class="progress"><span class="crumb">Provocarea ${R.qi + 1} din ${m.provocari.length}</span><span class="pdots">${puncte}</span></div>
      <div class="facts"><span class="chip">${esc(t.eticheta)}</span></div>
      <div class="qhead"><p class="question">${esc(q.intrebare)}</p>${btnAsculta('intrebare')}</div>
      ${q.imagine ? `<div class="imagine" role="img" aria-label="imagine">${esc(q.imagine)}</div>` : ''}
      ${q.pronunta ? `<button class="pron" data-act="asculta" data-v="pronunta" lang="${esc((L.limba || 'en').slice(0, 2))}">${icon.difuzor}<span>${esc(q.pronunta)}</span></button>` : ''}
      ${corp}${fb}
      ${R.blocat ? `<div class="row"><button class="btn go" data-act="urmatoarea">${ultima ? 'Vezi rezultatul' : 'Mai departe'}</button></div>` : ''}
    </section>`;
  }

  function vedereRezultat() {
    const m = misiune();
    const mesaj = R.stele === 3 ? 'Perfect! Nicio greșeală.' : R.stele === 2 ? 'Foarte bine!' : 'Misiune terminată! Reia-o ca să câștigi mai multe stele.';
    return `<section class="stage result">
      <span class="crumb">${esc(m.titlu)} · misiune încheiată</span>
      <div class="bigstars">${[1, 2, 3].map(i => stea(i <= R.stele, 60)).join('')}</div>
      <h2>${mesaj}</h2>
      <div><div class="bigxp">+${R.castigat} XP</div><small style="color:var(--muted)">din ${m.provocari.length * 20} posibile</small></div>
      <div class="row" style="justify-content:center"><button class="btn go" data-act="lume">Alege altă misiune</button><button class="btn" data-act="start" data-v="${R.mi}">Reia misiunea</button></div>
    </section>`;
  }

  function randeaza(sus) {
    actualizeazaAntet();
    if (main) {
      main.style.setProperty('--wc', `var(--lume-${L.id}, var(--lume-implicit))`);
      main.innerHTML = !R ? vedereLume() : R.faza === 'intro' ? vedereIntro() : R.faza === 'invata' ? vedereInvata() : R.faza === 'q' ? vedereProvocare() : vedereRezultat();
    }
    if (sus) window.scrollTo({ top: 0 });
    const inp = main && main.querySelector('input:not([disabled])');
    if (inp && R && R.faza === 'q') inp.focus({ preventScroll: true });
  }

  function pornesteProvocarea() {
    const q = provocare();
    R.token = (R.token || 0) + 1; R.qGreseli = 0; R.fb = null; R.blocat = false;
    R.st = TIPURI[q.tip].start(q) || {};
  }

  function api() {
    const token = R.token;
    const viu = () => R && R.token === token && R.faza === 'q';
    return {
      raspunde: (ok, extra) => { if (viu() && !R.blocat) raspunde(ok, extra); },
      redeseneaza: () => { if (viu()) randeaza(false); },
      curataMesaj: () => { if (viu()) R.fb = null; },
      vorbeste, lume: L
    };
  }

  function raspunde(ok, extra) {
    const q = provocare(), t = TIPURI[q.tip];
    if (ok) {
      const pts = R.qGreseli === 0 ? 20 : R.qGreseli === 1 ? 10 : 5;
      R.castigat += pts; P.xp += pts; salveaza();
      R.fb = { k: 'ok', t: `Corect! +${pts} XP`, x: q.deCe || '' }; R.blocat = true;
    } else {
      R.qGreseli++; R.greseli++;
      const max = q.incercari || t.incercari || 2;
      if (R.qGreseli >= max) { R.fb = { k: 'fail', t: 'Nu de data asta.', x: `Răspunsul corect: ${t.raspuns(q)}. ${q.deCe || ''}` }; R.blocat = true; }
      else R.fb = { k: 'hint', t: 'Mai încearcă!', x: [extra && extra.mesaj, q.indiciu ? 'Indiciu: ' + q.indiciu : ''].filter(Boolean).join(' ') };
    }
    randeaza(false);
  }

  function termina() {
    const m = misiune(), id = idMisiune(m, R.mi);
    R.stele = R.greseli === 0 ? 3 : R.greseli <= 2 ? 2 : 1;
    const vechi = P.gata[id];
    P.gata[id] = { stele: Math.max(R.stele, vechi ? vechi.stele : 0) };
    salveaza();
    R.faza = 'rezultat';
  }

  function textDeCitit(cheie) {
    if (cheie === 'salut') return [TEXT_SALUT, 'ro-RO'];
    if (!R) return ['', 'ro-RO'];
    const m = misiune();
    if (cheie === 'poveste') return [m.poveste, 'ro-RO'];
    if (cheie === 'explicatie') return [`${m.explicatie} ${m.exemplu || ''}`, 'ro-RO'];
    const q = provocare();
    if (cheie === 'pronunta') return [q.pronunta, L.limba || 'en-GB'];
    if (cheie === 'intrebare') return [q.intrebare, 'ro-RO'];
    return ['', 'ro-RO'];
  }

  let resetArmat = false;
  function actiuneMotor(a, v, el) {
    if (a === 'asculta') { const [t, l] = textDeCitit(v); if (t) vorbeste(t, l); return; }
    if (a === 'reset') {
      if (!resetArmat) { resetArmat = true; el.textContent = 'Sigur? Apasă din nou ca să ștergi tot progresul'; return; }
      resetArmat = false; P = gol(); salveaza();
      if (L) { R = null; return randeaza(true); }
      return hartaRandeaza();
    }
    if (!L) return;
    if (poateVorbi) { try { speechSynthesis.cancel(); } catch (e) { /* ignorăm */ } }
    if (a === 'lume') R = null;
    else if (a === 'start') { const i = +v; if (!jucabila(i)) return; R = { mi: i, faza: 'intro', qi: 0, castigat: 0, greseli: 0 }; }
    else if (a === 'invata') R.faza = 'invata';
    else if (a === 'incepe') { R.faza = 'q'; R.qi = 0; pornesteProvocarea(); }
    else if (a === 'urmatoarea') { R.qi++; if (R.qi >= misiune().provocari.length) termina(); else pornesteProvocarea(); }
    randeaza(true);
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (a && !a.disabled) { actiuneMotor(a.dataset.act, a.dataset.v, a); return; }
    const t = e.target.closest('[data-t]');
    if (t && !t.disabled && R && R.faza === 'q' && !R.blocat) {
      const q = provocare();
      try { TIPURI[q.tip].actiune(t.dataset.t, t.dataset.v, q, R.st, api(), t); } catch (err) { console.error(err); }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-enter]')) {
      e.preventDefault();
      const b = main && main.querySelector('[data-t="verifica"]');
      if (b && !b.disabled) b.click();
    }
  });

  function lume(def) {
    L = Object.assign({ misiuni: [] }, def); R = null; radacina = '../';
    document.documentElement.lang = 'ro';
    montaza(); valideaza(); randeaza(false);
  }

  /* ---------------- pagina principală ---------------- */
  const TEXT_SALUT = 'Salut! Eu sunt Ofi, bufnița exploratoare. Alege un joc și pornește în aventură. Fiecare răspuns corect îți aduce puncte, iar la final primești insigne.';
  let LUMI = [];
  function hartaRandeaza() {
    actualizeazaAntet();
    const stat = id => {
      const chei = Object.keys(P.gata).filter(k => k.startsWith(id + '-'));
      return { misiuni: chei.length, stele: chei.reduce((s, k) => s + (P.gata[k].stele || 0), 0) };
    };
    const card = w => {
      const s = stat(w.id);
      return `<a class="world" href="${esc(w.fisier)}" style="--wc:var(--lume-${esc(w.id)}, var(--lume-implicit))">
        <div class="band">${insigna(w.id, 46)}<h2>${esc(w.nume)}</h2></div>
        <div class="wbody"><p>${esc(w.descriere)}</p><p class="cls">${esc(w.clase)}</p>
          ${s.misiuni ? `<div class="wprog">${stea(true, 20)} ${s.stele} stele · ${s.misiuni} ${s.misiuni === 1 ? 'misiune gata' : 'misiuni gata'}</div>` : `<div class="wprog nou">Încă neexplorată</div>`}</div></a>`;
    };
    const joc = j => `<a class="game" href="${esc(j.fisier)}" style="--wc:${esc(j.culoare || 'var(--turq)')}">
        <span class="ic" aria-hidden="true">${esc(j.icon || '🎮')}</span><h2>${esc(j.nume)}</h2>
        <p>${esc(j.descriere)}</p><span class="who">${esc(j.clase)}</span><span class="btn go">Joacă ➜</span></a>`;
    const sticker = w => {
      const on = stat(w.id).misiuni > 0;
      return `<div class="sticker ${on ? '' : 'off'}">${insigna(w.id, 72)}<span>${on ? esc(w.nume) : 'Termină o misiune'}</span></div>`;
    };
    main.innerHTML = `
      <section class="panel" aria-labelledby="eq-titlu">
        <div class="hero-top">${bufnita(116).replace('<svg ', '<svg class="mascot" ')}
          <div class="hero-title"><p class="kicker">EduQuest • Clasele pregătitoare – a IV-a</p>
            <h1 id="eq-titlu">EduQuest Primar <span>– misiuni, jocuri și insigne pentru cei mici</span></h1></div></div>
        <div class="hero-body">
          <p class="lead">Salut! Eu sunt <strong>bufnița Ofi</strong>. Alege un joc și pornește în aventură. Fiecare răspuns corect îți aduce <strong>puncte</strong>, iar la final primești <strong>insigne</strong>.</p>
          <ul class="howto">
            <li><span aria-hidden="true">🎮</span> Alege un joc: științe, engleză, matematică sau informatică.</li>
            <li><span aria-hidden="true">🦉</span> Fiecare joc are un personaj care te ghidează.</li>
            <li><span aria-hidden="true">⭐</span> Strânge puncte și deblochează insigne.</li>
            <li><span aria-hidden="true">🏠</span> Butonul „EduQuest” te aduce înapoi aici.</li>
          </ul>
          <div class="row">${btnAsculta('salut', 'Ascultă ce spune Ofi')}</div>
        </div>
      </section>
      ${LUMI.length ? `<h2 class="section-title">🗺️ Lumile EduQuest</h2>
      <p class="section-sub">Câte o lume pentru fiecare disciplină, cu misiuni pe clase.</p>
      <section class="worlds" aria-label="Lumile">${LUMI.map(card).join('')}</section>` : ''}
      ${JOCURI.length ? `<h2 class="section-title">🎮 Jocuri CodeQuest</h2>
      <p class="section-sub">Aventuri întregi, cu personaje, provocări și insigne, făcute de elevii noștri.</p>
      <section class="games" aria-label="Jocuri CodeQuest">${JOCURI.map(joc).join('')}</section>` : ''}
      ${LUMI.length ? `<h2 class="section-title">🏅 Insignele tale</h2>
      <section class="stickers">${LUMI.map(sticker).join('')}</section>` : ''}
      <footer class="note"><p>EduQuest Primar este construit de elevii clasei a X-a la Informatică, cu ajutorul agenților AI. Conținutul fiecărui joc este verificat de profesori.</p>
        <span class="row"><a href="echipa.html">Pentru echipa de proiect</a>${LUMI.length ? '<button class="linkbtn" data-act="reset">Șterge progresul</button>' : ''}</span></footer>`;
  }
  let JOCURI = [];
  function harta(lumi, jocuri) {
    LUMI = Array.isArray(lumi) ? lumi : []; JOCURI = Array.isArray(jocuri) ? jocuri : []; radacina = '';
    montaza();
    if (!LUMI.length) document.querySelector('.top .player')?.remove(); /* fără lumi: punctele se strâng în fiecare joc */
    hartaRandeaza();
  }

  window.EduQuest = {
    lume, harta, tip,
    util: { esc, amesteca, norm, vorbeste, icon, stea, poateVorbi },
    get tipuri() { return Object.keys(TIPURI); }
  };
})();
