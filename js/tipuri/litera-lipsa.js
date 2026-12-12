/* =====================================================================
   TIP DE EXERCIȚIU: litera-lipsa
   Acesta este MODELUL pentru tipurile noi pe care le construiți voi.
   Copiați fișierul, redenumiți-l (de ex. js/tipuri/sortare.js) și
   schimbați numele tipului și cele patru funcții de mai jos.

   Cum îl folosești într-o misiune:
     { tip: 'litera-lipsa',
       intrebare: 'Ce literă lipsește?',
       cuvant: 'pear',          // cuvântul întreg
       lipsa: 1,                // poziția literei ascunse, numărând de la 0
       variante: ['e','a','i'], // literele dintre care alege copilul
       indiciu: '...', deCe: '...' }

   Cum îl încarci în pagina lumii tale (după motor.js):
     <script src="../js/tipuri/litera-lipsa.js"></script>
   ===================================================================== */
EduQuest.tip('litera-lipsa', {

  // numele pe care îl vede copilul deasupra exercițiului
  eticheta: 'Litera lipsă',

  // de câte ori poate greși copilul până i se arată răspunsul
  incercari: 2,

  // 1. VERIFICAREA DATELOR: întoarce o listă de mesaje pentru autorul misiunii.
  //    Lista goală înseamnă că totul e în regulă.
  valideaza(q) {
    const e = [];
    if (typeof q.cuvant !== 'string' || !q.cuvant) e.push('are nevoie de „cuvant”');
    else if (!Number.isInteger(q.lipsa) || q.lipsa < 0 || q.lipsa >= q.cuvant.length) e.push('„lipsa” este poziția literei care lipsește, numărând de la 0');
    if (!Array.isArray(q.variante) || q.variante.length < 2) e.push('are nevoie de cel puțin 2 „variante” (litere)');
    else if (typeof q.cuvant === 'string' && !q.variante.includes(q.cuvant[q.lipsa])) e.push('litera corectă trebuie să fie printre „variante”');
    return e;
  },

  // 2. STAREA DE PORNIRE: ce trebuie să ținem minte cât timp copilul lucrează
  start(q) {
    return { gresite: [] };
  },

  // 3. DESENUL: întoarce HTML. Butoanele au data-t (numele acțiunii) și data-v (valoarea).
  //    „blocat” este true după ce exercițiul s-a terminat.
  deseneaza(q, stare, blocat) {
    const { esc } = EduQuest.util;
    const litere = [...q.cuvant].map((l, i) =>
      i === q.lipsa ? `<span class="ll-gol">${blocat ? esc(l) : '?'}</span>` : `<span>${esc(l)}</span>`
    ).join('');
    const butoane = q.variante.map(v => {
      const gresit = stare.gresite.includes(v);
      return `<button class="tile ${gresit ? 'wrong' : ''}" data-t="alege" data-v="${esc(v)}" ${blocat || gresit ? 'disabled' : ''}>${esc(v)}</button>`;
    }).join('');
    return `<div class="ll-cuvant">${litere}</div><div class="pool" style="justify-content:center">${butoane}</div>`;
  },

  // 4. ACȚIUNEA: ce se întâmplă la clic. api.raspunde(true) = corect, api.raspunde(false) = greșit.
  //    Motorul se ocupă de XP, indicii, stele și butonul „Mai departe”.
  actiune(nume, valoare, q, stare, api) {
    if (nume !== 'alege') return;
    if (valoare === q.cuvant[q.lipsa]) api.raspunde(true);
    else { stare.gresite.push(valoare); api.raspunde(false); }
  },

  // răspunsul corect, arătat copilului dacă greșește de prea multe ori
  raspuns(q) { return q.cuvant; },

  // CSS-ul propriu al tipului (opțional). Folosiți variabilele de culoare din css/eduquest.css.
  stil: `
    .ll-cuvant { display: flex; justify-content: center; gap: 8px; font-family: var(--f-display); font-size: 48px; font-weight: 800; }
    .ll-cuvant span { min-width: 1ch; text-align: center; }
    .ll-gol { color: var(--wc); border-bottom: 5px solid var(--wc); min-width: 1.2ch; }
  `
});
